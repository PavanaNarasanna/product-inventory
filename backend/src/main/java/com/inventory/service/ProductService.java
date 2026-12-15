package com.inventory.service;

import com.inventory.dto.PagedResponse;
import com.inventory.dto.ProductRequest;
import com.inventory.dto.StockUpdateRequest;
import com.inventory.exception.BadRequestException;
import com.inventory.exception.ResourceNotFoundException;
import com.inventory.model.Category;
import com.inventory.model.Product;
import com.inventory.repository.CategoryRepository;
import com.inventory.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    // ── List / Search ──────────────────────────────────────────────────
    public PagedResponse<Product> getAll(String keyword, Long categoryId,
                                         int page, int size, String sortBy, String direction) {
        Sort sort = direction.equalsIgnoreCase("desc")
                ? Sort.by(sortBy).descending()
                : Sort.by(sortBy).ascending();
        Pageable pageable = PageRequest.of(page, size, sort);

        Page<Product> result;
        if (keyword != null && !keyword.isBlank()) {
            result = productRepository.searchByKeyword(keyword.trim(), pageable);
        } else if (categoryId != null) {
            result = productRepository.findByCategoryId(categoryId, pageable);
        } else {
            result = productRepository.findAll(pageable);
        }

        return new PagedResponse<>(
                result.getContent(),
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages(),
                result.isLast()
        );
    }

    public Product findById(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", id));
    }

    public List<Product> getLowStock(int threshold) {
        return productRepository.findByStockLessThanEqual(threshold);
    }

    // ── Create ─────────────────────────────────────────────────────────
    @Transactional
    public Product create(ProductRequest req) {
        Product product = new Product();
        mapRequestToProduct(req, product, null);
        return productRepository.save(product);
    }

    // ── Update ─────────────────────────────────────────────────────────
    @Transactional
    public Product update(Long id, ProductRequest req) {
        Product product = findById(id);
        mapRequestToProduct(req, product, id);
        return productRepository.save(product);
    }

    // ── Patch stock only ───────────────────────────────────────────────
    @Transactional
    public Product updateStock(Long id, StockUpdateRequest req) {
        Product product = findById(id);
        product.setStock(req.getStock());
        return productRepository.save(product);
    }

    // ── Delete ─────────────────────────────────────────────────────────
    @Transactional
    public void delete(Long id) {
        Product product = findById(id);
        productRepository.delete(product);
    }

    // ── Internal helper ───────────────────────────────────────────────
    private void mapRequestToProduct(ProductRequest req, Product product, Long existingId) {
        // SKU uniqueness check
        if (req.getSku() != null && !req.getSku().isBlank()) {
            long checkId = existingId == null ? -1L : existingId;
            if (productRepository.existsBySkuAndIdNot(req.getSku(), checkId)) {
                throw new BadRequestException("SKU '" + req.getSku() + "' is already in use");
            }
        }

        product.setName(req.getName().trim());
        product.setDescription(req.getDescription());
        product.setPrice(req.getPrice());
        product.setStock(req.getStock() != null ? req.getStock() : 0);
        product.setSku(req.getSku());

        if (req.getCategoryId() != null) {
            Category category = categoryRepository.findById(req.getCategoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category", req.getCategoryId()));
            product.setCategory(category);
        } else {
            product.setCategory(null);
        }
    }
}
