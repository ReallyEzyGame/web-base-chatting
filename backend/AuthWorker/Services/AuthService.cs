using System.ComponentModel.DataAnnotations;
using Auth;
using AuthWorker.Data;
using AuthWorker.Models;
using Grpc.Core;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace AuthWorker.Services;

public class AuthService : Auth.AuthService.AuthServiceBase
{
    private readonly AppDbContext _dbContext;
    private readonly ILogger<AuthService> _logger;

    public AuthService(AppDbContext dbContext, ILogger<AuthService> logger)
    {
        _logger = logger;
        _dbContext = dbContext;
    }

    public override async Task<LoginResponse> CreateNewUser(SignupRequest request, ServerCallContext context)
    {
        _logger.LogInformation($"Check database for user: {request.Username}");

        var user = await _dbContext.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.name == request.Username);
        
        if (user != null)
        {
            _logger.LogWarning("Username have already been used. Please try with other name");
            return new LoginResponse
            {
                IsValid = false,
                JwtToken = string.Empty
            };
        }

        try
        {
            var newUser = new User
            {
                email = request.Email,
                name = request.Username,
                password = request.Password
            };

            _dbContext.Users.Add(newUser);
            _dbContext.SaveChanges();
            
            _logger.LogInformation($"Created new account for {request.Username} successfully");
            return new LoginResponse
            {
                IsValid = true,
                JwtToken = "JWT mock key"
            };
        } catch(Exception err)
        {
            _logger.LogWarning($"Unexpected error: {err}");

            return new LoginResponse {
                IsValid = false,
                JwtToken = string.Empty
            };
        }
    }

    public override async Task<LoginResponse> ValidateUser(LoginRequest request, ServerCallContext context)
    {
        _logger.LogInformation($"Checking database for user: {request.Username}");
        
        var user = await _dbContext.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.name == request.Username);
        
        if (user != null && user.password == request.Password)
        {
            _logger.LogInformation("Password matched. Authentication successful.");

            return new LoginResponse
            {
                IsValid = true,
                JwtToken = "jwt_token_soon"
            };
        }

        _logger.LogWarning("Authentication failed. Invalid username or password");

        return new LoginResponse
        {
            IsValid = false,
            JwtToken = string.Empty
        };
    }
}