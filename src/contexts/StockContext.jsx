import React, { createContext, useState, useContext, useEffect } from 'react';
import toast from 'react-hot-toast';
import { readStorage } from '../utils/storage';

const StockContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useStock = () => {
    return useContext(StockContext);
};

export const StockProvider = ({ children }) => {
    const [stockItems, setStockItems] = useState(() =>
        readStorage('theRoosterStock', [])
    );

    useEffect(() => {
        localStorage.setItem('theRoosterStock', JSON.stringify(stockItems));
    }, [stockItems]);

    const addStockItem = (newItem) => {
        setStockItems(prev => [...prev, { ...newItem, id: Date.now().toString() }]);
        toast.success('Item adicionado ao estoque!');
    };

    const updateStockItem = (id, updatedData) => {
        setStockItems(prev => prev.map(item => item.id === id ? { ...item, ...updatedData } : item));
        toast.success('Item atualizado!');
    };

    const deleteStockItem = (id) => {
        setStockItems(prev => prev.filter(item => item.id !== id));
        toast.success('Item removido do estoque.');
    };

    const addQuantity = (id, amount) => {
        setStockItems(prev => prev.map(item => {
            if (item.id === id) {
                const newQuantity = parseFloat(item.quantity) + parseFloat(amount);
                return { ...item, quantity: newQuantity };
            }
            return item;
        }));
        toast.success('Estoque adicionado!');
    };

    const removeQuantity = (id, amount) => {
         setStockItems(prev => prev.map(item => {
            if (item.id === id) {
                const newQuantity = parseFloat(item.quantity) - parseFloat(amount);
                if (newQuantity < item.minThreshold) {
                     toast.error(`Alerta: Estoque baixo de ${item.name}!`);
                }
                return { ...item, quantity: Math.max(0, newQuantity) };
            }
            return item;
        }));
    };

    const getLowStockItems = () => {
        return stockItems.filter(item => item.quantity <= item.minThreshold);
    };

    const value = {
        stockItems,
        addStockItem,
        updateStockItem,
        deleteStockItem,
        addQuantity,
        removeQuantity,
        getLowStockItems
    };

    return (
        <StockContext.Provider value={value}>
            {children}
        </StockContext.Provider>
    );
};
