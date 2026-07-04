using System.ComponentModel.DataAnnotations.Schema;

namespace AuthWorker.Models;

[Table("users")]
public class User
{
    [Column("id")]
    public Guid Id { get; set; } 

    [Column("name")]
    public required string name { get; set; }
    
    [Column("email")]
    public required string email { get; set; }
    [Column("password")]
    public required string password { get; set; }
}