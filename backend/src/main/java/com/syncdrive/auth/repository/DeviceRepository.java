package com.syncdrive.auth.repository;

import com.syncdrive.auth.entity.Device;
import com.syncdrive.auth.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface DeviceRepository extends JpaRepository<Device, UUID> {

    List<Device> findByUser(User user);

    List<Device> findByUserId(UUID userId);
}