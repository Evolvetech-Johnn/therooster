import React, { createContext, useState, useContext, useEffect } from 'react';
import { readStorage } from '../utils/storage';

const STORE_KEY = 'therooster_store_config';

const DEFAULT_CONFIG = {
    isOpen: true,
    deliveryFee: 5.00,
    minOrder: 20.00,
    waitTime: '40-60 min'
};

const loadConfig = () => ({ ...DEFAULT_CONFIG, ...readStorage(STORE_KEY, {}) });

const StoreContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useStore = () => {
    const context = useContext(StoreContext);
    if (!context) {
        throw new Error('useStore must be used within a StoreProvider');
    }
    return context;
};

export const StoreProvider = ({ children }) => {
    const [storeConfig, setStoreConfig] = useState(loadConfig);

    useEffect(() => {
        localStorage.setItem(STORE_KEY, JSON.stringify(storeConfig));
    }, [storeConfig]);

    useEffect(() => {
        const handleStorage = (event) => {
            if (event.key === STORE_KEY) setStoreConfig(loadConfig());
        };
        window.addEventListener('storage', handleStorage);
        return () => window.removeEventListener('storage', handleStorage);
    }, []);

    const toggleStoreOpen = () => {
        setStoreConfig(prev => ({ ...prev, isOpen: !prev.isOpen }));
    };

    const updateStoreSettings = (newSettings) => {
        setStoreConfig(prev => ({ ...prev, ...newSettings }));
    };

    return (
        <StoreContext.Provider value={{
            storeConfig,
            toggleStoreOpen,
            updateStoreSettings,
            isOpen: storeConfig.isOpen
        }}>
            {children}
        </StoreContext.Provider>
    );
};
