import time
import grpc
from concurrent import futures

# import generated class
import backend.StoreWorker.store_pb2 as store_pb2
import backend.StoreWorker.store_pb2_grpc as store_pb2_grpc

class StoreServiceServicer(store_pb2_grpc.StoreServiceServicer):
    
    def GenerateTextStream(self, request, context):
        print(f"Received prompt: '{request.user_prompt} for model: {request.model_type}")

        simulate_response = f"this is a mock response 1 2 3 4 5 6  7 8 8 9 10 11 12 13 14 15 16 17 18 19 20"
        words = simulate_response.split(" ")

        for word in words:
            time.sleep(0.2)

            yield store_pb2.TokenResponse(token_chunk=f"{word} ")
        print("Finished generating response")

def serve():
    server = grpc.server(futures.ThreadPoolExecutor(max_workers=10))

    store_pb2_grpc.add_StoreServiceServicer_to_server(StoreServiceServicer(), server)

    server.add_insecure_port('[::]:5002')

    print("Python LLM Store Service started on port 5002...")
    server.start()

    server.wait_for_termination()

if __name__ == '__main__':
    serve()