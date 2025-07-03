package com.notenode.backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.notenode.backend.service.MinioService;

import java.io.InputStream;

import com.notenode.backend.config.MinioConfig;

@RestController
@RequestMapping("/minio")
public class MinioController {
    private final MinioService minioService;
    private final MinioConfig minioConfig;

    public MinioController(MinioService minioService, MinioConfig minioConfig) {
        this.minioService = minioService;
        this.minioConfig = minioConfig;
    }

    @PostMapping("/upload")
    public String upload(@RequestParam("file") MultipartFile file) {
        try {            
            minioService.uploadFile(minioConfig.getBucketName(), file.getOriginalFilename(),
                    file.getInputStream(), file.getContentType());
            return "File uploaded successfully!";
        } catch (Exception e) {
            return "Upload failed: " + e.getMessage();
        }
    }

    @GetMapping("/download/{fileName}")
    public InputStream download(@PathVariable String fileName) {
        try {
            return minioService.downloadFile(minioConfig.getBucketName(), fileName);
        } catch (Exception e) {
            return null;
        }
    }

    @GetMapping("/exists/{fileName}")
    public ResponseEntity<Boolean> checkFileExists(@PathVariable String fileName,
                                                   @RequestParam(value = "strict", defaultValue = "false") boolean strictMode) {
        boolean exists = minioService.fileExists(minioConfig.getBucketName(), fileName, strictMode);
        return ResponseEntity.ok(exists);
    }
}
