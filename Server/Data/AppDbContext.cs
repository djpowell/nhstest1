using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;
using Server.Models;

namespace Server.Data;

public partial class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<Building> Buildings { get; set; }

    public virtual DbSet<DimRole> DimRoles { get; set; }

    public virtual DbSet<DimStatus> DimStatuses { get; set; }

    public virtual DbSet<Location> Locations { get; set; }

    public virtual DbSet<Region> Regions { get; set; }

    public virtual DbSet<Site> Sites { get; set; }

    public virtual DbSet<SpaceRequest> SpaceRequests { get; set; }

    public virtual DbSet<User> Users { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Building>(entity =>
        {
            entity.HasKey(e => e.BuildingId).HasName("Buildings_pk");

            entity.ToTable("Buildings", "ef");

            entity.Property(e => e.BuildingName)
                .HasMaxLength(100)
                .IsUnicode(false);

            entity.HasOne(d => d.Site).WithMany(p => p.Buildings)
                .HasForeignKey(d => d.SiteId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("Buildings_Sites_SiteId_fk");
        });

        modelBuilder.Entity<DimRole>(entity =>
        {
            entity.HasKey(e => e.RoleId).HasName("DimRoles_pk");

            entity.ToTable("DimRoles", "ef");

            entity.Property(e => e.RoleId).ValueGeneratedNever();
            entity.Property(e => e.RoleCaption)
                .HasMaxLength(20)
                .IsUnicode(false);
        });

        modelBuilder.Entity<DimStatus>(entity =>
        {
            entity.HasKey(e => e.StatusId).HasName("DimStatus_pk");

            entity.ToTable("DimStatus", "ef");

            entity.Property(e => e.StatusId).ValueGeneratedNever();
            entity.Property(e => e.StatusCaption)
                .HasMaxLength(20)
                .IsUnicode(false);
        });

        modelBuilder.Entity<Location>(entity =>
        {
            entity
                .HasNoKey()
                .ToView("Locations", "ef");

            entity.Property(e => e.BuildingName)
                .HasMaxLength(100)
                .IsUnicode(false);
            entity.Property(e => e.RegionName)
                .HasMaxLength(255)
                .IsUnicode(false);
            entity.Property(e => e.SiteName)
                .HasMaxLength(100)
                .IsUnicode(false);
        });

        modelBuilder.Entity<Region>(entity =>
        {
            entity.HasKey(e => e.RegionId).HasName("Regions_pk");

            entity.ToTable("Regions", "ef");

            entity.Property(e => e.RegionName)
                .HasMaxLength(255)
                .IsUnicode(false);
        });

        modelBuilder.Entity<Site>(entity =>
        {
            entity.HasKey(e => e.SiteId).HasName("Sites_pk");

            entity.ToTable("Sites", "ef");

            entity.Property(e => e.SiteName)
                .HasMaxLength(100)
                .IsUnicode(false);

            entity.HasOne(d => d.Region).WithMany(p => p.Sites)
                .HasForeignKey(d => d.RegionId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("Sites_Regions_RegionId_fk");
        });

        modelBuilder.Entity<SpaceRequest>(entity =>
        {
            entity.HasKey(e => e.SpaceRequestId).HasName("SpaceRequests_pk");

            entity.ToTable("SpaceRequests", "ef");

            entity.Property(e => e.AdditionalRequirements).IsUnicode(false);
            entity.Property(e => e.BudgetHolderEmail)
                .HasMaxLength(100)
                .IsUnicode(false);
            entity.Property(e => e.BudgetHolderName)
                .HasMaxLength(100)
                .IsUnicode(false);
            entity.Property(e => e.CostCode)
                .HasMaxLength(10)
                .IsUnicode(false);
            entity.Property(e => e.RequestApprovedTime).HasColumnType("datetime");
            entity.Property(e => e.RequestCreatedTime)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.RequestedEndTime).HasColumnType("datetime");
            entity.Property(e => e.RequestedStartTime).HasColumnType("datetime");

            entity.HasOne(d => d.Building).WithMany(p => p.SpaceRequests)
                .HasForeignKey(d => d.BuildingId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("SpaceRequests_Buildings_BuildingId_fk");

            entity.HasOne(d => d.RequesterUser).WithMany(p => p.SpaceRequests)
                .HasForeignKey(d => d.RequesterUserId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("SpaceRequests_Users_UserId_fk");

            entity.HasOne(d => d.Status).WithMany(p => p.SpaceRequests)
                .HasForeignKey(d => d.StatusId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("SpaceRequests_DimStatus_StatusId_fk");
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(e => e.UserId).HasName("Users_pk");

            entity.ToTable("Users", "ef");

            entity.HasIndex(e => e.Email, "Users_Email_uindex").IsUnique();

            entity.Property(e => e.Email)
                .HasMaxLength(100)
                .IsUnicode(false);
            entity.Property(e => e.Name)
                .HasMaxLength(100)
                .IsUnicode(false);
            entity.Property(e => e.Password)
                .HasMaxLength(100)
                .IsUnicode(false);

            entity.HasOne(d => d.Role).WithMany(p => p.Users)
                .HasForeignKey(d => d.RoleId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("Users_DimRoles_RoleId_fk");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
