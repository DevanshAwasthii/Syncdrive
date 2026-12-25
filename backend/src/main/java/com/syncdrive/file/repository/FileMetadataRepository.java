package com.syncdrive.file.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.syncdrive.auth.entity.User;
import com.syncdrive.file.entity.FileMetadata;

public interface FileMetadataRepository
        extends JpaRepository<FileMetadata, UUID> {

    List<FileMetadata> findByUserAndDeletedFalse(User user);

    Optional<FileMetadata> findByIdAndUser(UUID id, User user);

    List<FileMetadata> findByUserIdAndDeletedFalse(UUID userId);

    boolean existsByS3Key(String s3Key);
    
}