package main

import (
	"context"
	"gateway/pb"
	"io"
	"log"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"google.golang.org/grpc"
	"google.golang.org/grpc/credentials/insecure"
)

type UserSignUp struct {
	Username string `json:"username"`
	Email    string `json:"email"`
	Password string `json:"password"`
}

type UserSignIn struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

type SignInResponse struct {
	Id      string `json:"id"`
	JWToken string `json:"jwt_token"`
}

type UserRequest struct {
	Message   string `json:"message"`
	Role      string `json:"role"`
	Timestamp string `json:"timestamp"`
	ModelType string `json:"model_type"`
	Thinking  string `json:"thinking"`
}

type UserResponse struct {
	Content   string `json:"content"`
	Role      string `json:"role"`
	Timestamp string `json:"timestamp"`
}

var healthOK = map[string]string{
	"message": "Work totally fine",
}

// ----------------------------- gRPC -------------------------------------
var authClient pb.AuthServiceClient
var storeClient pb.StoreServiceClient

func getHealth(c *gin.Context) {
	c.IndentedJSON(http.StatusOK, healthOK)
}

func postSignInWithPassword(c *gin.Context) {
	var payload UserSignIn
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request payload"})
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	grpcRequest := &pb.LoginRequest{
		Username: payload.Username,
		Password: payload.Password,
	}

	grpcResponse, err := authClient.ValidateUser(ctx, grpcRequest)

	if err != nil {
		log.Print("gRPC Call falied: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Auth service unavailable"})
		return
	}

	if grpcResponse.IsValid {
		c.JSON(http.StatusOK, SignInResponse{
			Id:      "temp-id",
			JWToken: grpcResponse.JwtToken,
		})
	} else {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid username or password"})
	}
}

func postSignUpWithEmail(c *gin.Context) {
	var payload UserSignUp
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request payload"})
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	grpcRequest := &pb.SignupRequest{
		Username: payload.Username,
		Email:    payload.Email,
		Password: payload.Password,
	}

	grpcResponse, err := authClient.CreateNewUser(ctx, grpcRequest)

	if err != nil {
		log.Print("gRPC call failed: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Auth service unavailable"})
		return
	}

	if grpcResponse.IsValid {
		c.JSON(http.StatusOK, SignInResponse{
			Id:      "temp-id",
			JWToken: grpcResponse.JwtToken,
		})
	} else {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid request payload"})
	}
}

func postChatWithLLM(c *gin.Context) {
	var payload UserRequest

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request payload"})
		return
	}

	ctx := context.Background()

	stream, err := storeClient.GenerateTextStream(ctx, &pb.PromptRequest{
		UserPrompt: payload.Message,
		ModelType:  payload.ModelType,
	})

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to connect to LLM Engine"})
		return
	}
	// tell Browser to expect a stream of data (Server-Sent event)
	c.Writer.Header().Set("Content-Type", "text/event-stream")
	c.Writer.Header().Set("Cache-Control", "no-cache")
	c.Writer.Header().Set("Connection", "kepp-alive")

	c.Stream(func(w io.Writer) bool {
		tokenResponse, err := stream.Recv()

		if err == io.EOF {
			return false // finish, end the loop
		}
		if err != nil {
			log.Printf("Error reading stream: %v", err)
		}

		c.SSEvent("message", tokenResponse.TokenChunk)
		return true // continue the loop
	})
}

func main() {
	conn, err := grpc.NewClient("localhost:5286", grpc.WithTransportCredentials(insecure.NewCredentials()))
	storeConn, storeErr := grpc.NewClient("localhost:5002", grpc.WithTransportCredentials(insecure.NewCredentials()))

	if err != nil {
		log.Fatal("Failed to connect to C# Auth Service: %v", err)
	}
	if storeErr != nil {
		log.Fatal("Failed to connect to Python Store Service: %v", err)
	}

	defer conn.Close()
	defer storeConn.Close()

	authClient = pb.NewAuthServiceClient(conn)
	storeClient = pb.NewStoreServiceClient(storeConn)
	router := gin.Default()

	router.GET("/health", getHealth)
	router.POST("/api/login", postSignInWithPassword)
	router.POST("api/signup", postSignUpWithEmail)
	router.POST("/api/chat", postChatWithLLM)

	log.Println("Go API Gateway running on http://localhost:8080")
	router.Run(":8080")
}
