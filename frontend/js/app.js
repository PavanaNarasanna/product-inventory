/**
 * Product Inventory — AngularJS 1.8 Application
 * Backend: Spring Boot REST API on http://localhost:8080
 */
(function () {
    'use strict';

    // ── Module ─────────────────────────────────────────────────────────
    var app = angular.module('inventoryApp', []);

    // ── API Base URL ───────────────────────────────────────────────────
    app.constant('API_URL', 'http://localhost:8080/api');

    // ══════════════════════════════════════════════════════════════════
    // Services
    // ══════════════════════════════════════════════════════════════════

    // ── Product Service ────────────────────────────────────────────────
    app.service('ProductService', ['$http', 'API_URL', function ($http, API_URL) {
        var base = API_URL + '/products';

        this.getAll = function (params) {
            return $http.get(base, { params: params });
        };
        this.getById = function (id) {
            return $http.get(base + '/' + id);
        };
        this.getLowStock = function (threshold) {
            return $http.get(base + '/low-stock', { params: { threshold: threshold } });
        };
        this.create = function (data) {
            return $http.post(base, data);
        };
        this.update = function (id, data) {
            return $http.put(base + '/' + id, data);
        };
        this.updateStock = function (id, stock) {
            return $http.patch(base + '/' + id + '/stock', { stock: stock });
        };
        this.remove = function (id) {
            return $http.delete(base + '/' + id);
        };
    }]);

    // ── Category Service ───────────────────────────────────────────────
    app.service('CategoryService', ['$http', 'API_URL', function ($http, API_URL) {
        var base = API_URL + '/categories';

        this.getAll = function () {
            return $http.get(base);
        };
        this.create = function (data) {
            return $http.post(base, data);
        };
        this.update = function (id, data) {
            return $http.put(base + '/' + id, data);
        };
        this.remove = function (id) {
            return $http.delete(base + '/' + id);
        };
    }]);

    // ══════════════════════════════════════════════════════════════════
    // Main Application Controller
    // ══════════════════════════════════════════════════════════════════
    app.controller('AppController', [
        '$scope', '$timeout', 'ProductService', 'CategoryService',
        function ($scope, $timeout, ProductService, CategoryService) {

            var vm = this;

            // ── State ──────────────────────────────────────────────────
            vm.currentView      = 'products';
            vm.products         = [];
            vm.categories       = [];
            vm.lowStockProducts = [];
            vm.lowStockThreshold = 10;
            vm.saving           = false;
            vm.formError        = '';
            vm.loading          = { products: false, categories: false, lowstock: false };
            vm.toast            = { visible: false, message: '', error: false };

            vm.search = {
                keyword:    '',
                categoryId: '',
                sortBy:     'name',
                direction:  'asc'
            };

            vm.page = {
                current:       0,
                size:          10,
                totalPages:    0,
                totalElements: 0,
                last:          true
            };

            vm.modals = { product: false, category: false, stock: false };

            vm.productForm  = {};
            vm.categoryForm = {};
            vm.stockForm    = {};

            // ── View switching ─────────────────────────────────────────
            vm.setView = function (view) {
                vm.currentView = view;
                if (view === 'lowstock') vm.loadLowStock();
                if (view === 'categories') vm.loadCategories();
            };

            // ── Toast ──────────────────────────────────────────────────
            vm.showToast = function (message, isError) {
                vm.toast = { visible: true, message: message, error: !!isError };
                $timeout(function () { vm.toast.visible = false; }, 3000);
            };

            // ── Extract error message ──────────────────────────────────
            vm.errMsg = function (response) {
                if (!response || !response.data) return 'An unexpected error occurred.';
                var d = response.data;
                if (d.message) return d.message;
                if (d.fieldErrors) {
                    return Object.values(d.fieldErrors).join(' | ');
                }
                return 'An unexpected error occurred.';
            };

            // ══════════════════════════════════════════════════════════
            // PRODUCTS
            // ══════════════════════════════════════════════════════════
            vm.loadProducts = function () {
                vm.loading.products = true;
                var params = {
                    page:       vm.page.current,
                    size:       vm.page.size,
                    sortBy:     vm.search.sortBy,
                    direction:  vm.search.direction
                };
                if (vm.search.keyword)    params.keyword    = vm.search.keyword;
                if (vm.search.categoryId) params.categoryId = vm.search.categoryId;

                ProductService.getAll(params).then(function (res) {
                    vm.products            = res.data.content;
                    vm.page.current        = res.data.page;
                    vm.page.totalPages     = res.data.totalPages;
                    vm.page.totalElements  = res.data.totalElements;
                    vm.page.last           = res.data.last;
                }).catch(function (err) {
                    vm.showToast('Failed to load products: ' + vm.errMsg(err), true);
                }).finally(function () {
                    vm.loading.products = false;
                });
            };

            vm.goToPage = function (p) {
                vm.page.current = p;
                vm.loadProducts();
            };

            // Debounce keyword search
            var searchDebounce;
            vm.onSearchChange = function () {
                $timeout.cancel(searchDebounce);
                searchDebounce = $timeout(function () {
                    vm.page.current = 0;
                    vm.loadProducts();
                }, 400);
            };

            vm.openProductForm = function (product) {
                vm.formError = '';
                if (product) {
                    vm.productForm = {
                        id:          product.id,
                        name:        product.name,
                        description: product.description,
                        price:       product.price,
                        stock:       product.stock,
                        sku:         product.sku,
                        categoryId:  product.category ? String(product.category.id) : ''
                    };
                } else {
                    vm.productForm = { stock: 0 };
                }
                vm.modals.product = true;
            };

            vm.saveProduct = function () {
                vm.saving    = true;
                vm.formError = '';

                var payload = {
                    name:        vm.productForm.name,
                    description: vm.productForm.description,
                    price:       parseFloat(vm.productForm.price),
                    stock:       parseInt(vm.productForm.stock) || 0,
                    sku:         vm.productForm.sku || null,
                    categoryId:  vm.productForm.categoryId ? parseInt(vm.productForm.categoryId) : null
                };

                var promise = vm.productForm.id
                    ? ProductService.update(vm.productForm.id, payload)
                    : ProductService.create(payload);

                promise.then(function () {
                    vm.closeModals();
                    vm.loadProducts();
                    vm.showToast(vm.productForm.id ? 'Product updated.' : 'Product created.');
                }).catch(function (err) {
                    vm.formError = vm.errMsg(err);
                }).finally(function () {
                    vm.saving = false;
                });
            };

            vm.deleteProduct = function (id) {
                if (!confirm('Delete this product?')) return;
                ProductService.remove(id).then(function () {
                    vm.loadProducts();
                    vm.showToast('Product deleted.');
                }).catch(function (err) {
                    vm.showToast(vm.errMsg(err), true);
                });
            };

            // ── Stock modal ────────────────────────────────────────────
            vm.openStockModal = function (product) {
                vm.formError = '';
                vm.stockForm = { id: product.id, name: product.name, stock: product.stock };
                vm.modals.stock = true;
            };

            vm.saveStock = function () {
                vm.saving    = true;
                vm.formError = '';
                ProductService.updateStock(vm.stockForm.id, parseInt(vm.stockForm.stock))
                    .then(function () {
                        vm.closeModals();
                        vm.loadProducts();
                        if (vm.currentView === 'lowstock') vm.loadLowStock();
                        vm.showToast('Stock updated.');
                    }).catch(function (err) {
                        vm.formError = vm.errMsg(err);
                    }).finally(function () {
                        vm.saving = false;
                    });
            };

            // ══════════════════════════════════════════════════════════
            // CATEGORIES
            // ══════════════════════════════════════════════════════════
            vm.loadCategories = function () {
                vm.loading.categories = true;
                CategoryService.getAll().then(function (res) {
                    vm.categories = res.data;
                }).catch(function (err) {
                    vm.showToast('Failed to load categories: ' + vm.errMsg(err), true);
                }).finally(function () {
                    vm.loading.categories = false;
                });
            };

            vm.openCategoryForm = function (category) {
                vm.formError = '';
                vm.categoryForm = category
                    ? { id: category.id, name: category.name, description: category.description }
                    : {};
                vm.modals.category = true;
            };

            vm.saveCategory = function () {
                vm.saving    = true;
                vm.formError = '';

                var payload = {
                    name:        vm.categoryForm.name,
                    description: vm.categoryForm.description
                };

                var promise = vm.categoryForm.id
                    ? CategoryService.update(vm.categoryForm.id, payload)
                    : CategoryService.create(payload);

                promise.then(function () {
                    vm.closeModals();
                    vm.loadCategories();
                    vm.showToast(vm.categoryForm.id ? 'Category updated.' : 'Category created.');
                }).catch(function (err) {
                    vm.formError = vm.errMsg(err);
                }).finally(function () {
                    vm.saving = false;
                });
            };

            vm.deleteCategory = function (id) {
                if (!confirm('Delete this category? Products in it will be uncategorized.')) return;
                CategoryService.remove(id).then(function () {
                    vm.loadCategories();
                    vm.loadProducts();
                    vm.showToast('Category deleted.');
                }).catch(function (err) {
                    vm.showToast(vm.errMsg(err), true);
                });
            };

            // ══════════════════════════════════════════════════════════
            // LOW STOCK
            // ══════════════════════════════════════════════════════════
            vm.loadLowStock = function () {
                vm.loading.lowstock = true;
                ProductService.getLowStock(vm.lowStockThreshold).then(function (res) {
                    vm.lowStockProducts = res.data;
                }).catch(function (err) {
                    vm.showToast('Failed to load low-stock list: ' + vm.errMsg(err), true);
                }).finally(function () {
                    vm.loading.lowstock = false;
                });
            };

            // ── Shared modal close ─────────────────────────────────────
            vm.closeModals = function () {
                vm.modals  = { product: false, category: false, stock: false };
                vm.formError = '';
            };

            // ── Boot ───────────────────────────────────────────────────
            vm.loadCategories();
            vm.loadProducts();
        }
    ]);

})();
