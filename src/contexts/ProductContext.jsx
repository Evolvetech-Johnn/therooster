import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { products as initialProducts, categories as localCategories } from '../services/mockData';
import { v4 as uuidv4 } from 'uuid';
import { readStorage } from '../utils/storage';
import { FALLBACK_IMAGE, refreshSeedImage } from '../utils/productImages';
import { isRemote } from '../services/supabase';
import { fetchCatalog, insertProduct, patchProduct, removeProduct, watchTable } from '../services/catalogApi';
import StatusScreen from '../components/common/StatusScreen';

const ProductContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useProducts = () => {
    const context = useContext(ProductContext);
    if (!context) {
        throw new Error('useProducts must be used within a ProductProvider');
    }
    return context;
};

// O id da URL é texto e o do cardápio pode ser número
const sameId = (a, b) => String(a) === String(b);

const buildValue = ({ products, categories, ...actions }) => ({
    products,
    categories,
    ...actions,
    getProductById: (id) => products.find(p => sameId(p.id, id)),
    getProductsByCategory: (categoryId) =>
        categoryId === 'todos' ? products : products.filter(p => p.category === categoryId),
});

const LocalProductProvider = ({ children }) => {
    // Load from localStorage if available, otherwise use mockData
    const [products, setProducts] = useState(() =>
        readStorage('therooster_products', initialProducts).map(refreshSeedImage)
    );

    // Persist to localStorage whenever products change
    useEffect(() => {
        localStorage.setItem('therooster_products', JSON.stringify(products));
    }, [products]);

    const addProduct = async (productData) => {
        const newProduct = {
            id: uuidv4(),
            ...productData,
            image: productData.image || FALLBACK_IMAGE
        };
        setProducts(prev => [...prev, newProduct]);
        return newProduct;
    };

    const updateProduct = async (id, updatedData) => {
        setProducts(prev => prev.map(prod =>
            sameId(prod.id, id) ? { ...prod, ...updatedData } : prod
        ));
    };

    const deleteProduct = async (id) => {
        setProducts(prev => prev.filter(prod => !sameId(prod.id, id)));
    };

    const toggleProductAvailability = async (id) => {
        setProducts(prev => prev.map(prod =>
            sameId(prod.id, id) ? { ...prod, available: !prod.available } : prod
        ));
    };

    return (
        <ProductContext.Provider value={buildValue({
            products,
            categories: localCategories,
            addProduct,
            updateProduct,
            deleteProduct,
            toggleProductAvailability,
        })}>
            {children}
        </ProductContext.Provider>
    );
};

const RemoteProductProvider = ({ children }) => {
    const [catalog, setCatalog] = useState(null);
    const [failed, setFailed] = useState(false);

    const reload = useCallback(
        () =>
            fetchCatalog().then(
                (data) => {
                    setCatalog(data);
                    setFailed(false);
                },
                (error) => {
                    console.error('Falha ao carregar o cardápio', error);
                    setFailed(true);
                },
            ),
        [],
    );

    useEffect(() => {
        reload();
        return watchTable('products', reload);
    }, [reload]);

    // Mantém a tela atual se uma recarga falhar depois da primeira carga
    if (!catalog) {
        return failed
            ? <StatusScreen message="Não foi possível carregar o cardápio." onRetry={reload} />
            : <StatusScreen message="Carregando o cardápio..." />;
    }

    const addProduct = async (data) => {
        const created = await insertProduct(data);
        await reload();
        return created;
    };

    const updateProduct = async (id, data) => {
        await patchProduct(id, data);
        await reload();
    };

    const deleteProduct = async (id) => {
        await removeProduct(id);
        await reload();
    };

    const toggleProductAvailability = async (id) => {
        const product = catalog.products.find(p => sameId(p.id, id));
        if (product) await updateProduct(id, { available: !product.available });
    };

    return (
        <ProductContext.Provider value={buildValue({
            ...catalog,
            addProduct,
            updateProduct,
            deleteProduct,
            toggleProductAvailability,
        })}>
            {children}
        </ProductContext.Provider>
    );
};

export const ProductProvider = (props) =>
  isRemote ? <RemoteProductProvider {...props} /> : <LocalProductProvider {...props} />;
