package com.inventory.service;

import com.inventory.dto.CategoryRequest;
import com.inventory.exception.BadRequestException;
import com.inventory.exception.ResourceNotFoundException;
import com.inventory.model.Category;
import com.inventory.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public List<Category> findAll() {
        return categoryRepository.findAll();
    }

    public Category findById(Long id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category", id));
    }

    @Transactional
    public Category create(CategoryRequest req) {
        if (categoryRepository.existsByNameIgnoreCase(req.getName())) {
            throw new BadRequestException("Category with name '" + req.getName() + "' already exists");
        }
        Category category = new Category();
        category.setName(req.getName().trim());
        category.setDescription(req.getDescription());
        return categoryRepository.save(category);
    }

    @Transactional
    public Category update(Long id, CategoryRequest req) {
        Category category = findById(id);
        // Check uniqueness only if name changed
        if (!category.getName().equalsIgnoreCase(req.getName()) &&
                categoryRepository.existsByNameIgnoreCase(req.getName())) {
            throw new BadRequestException("Category with name '" + req.getName() + "' already exists");
        }
        category.setName(req.getName().trim());
        category.setDescription(req.getDescription());
        return categoryRepository.save(category);
    }

    @Transactional
    public void delete(Long id) {
        Category category = findById(id);
        categoryRepository.delete(category);
    }
}
