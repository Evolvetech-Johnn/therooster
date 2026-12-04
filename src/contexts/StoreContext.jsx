import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { readStorage } from '../utils/storage';
import { isRemote } from '../services/supabase';
import { fetchSettings, saveSettings, watchTable } from '../services/catalogApi';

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

const buildValue = (storeConfig, updateStoreSettings) => ({
    storeConfig,
    updateStoreSettings,
    toggleStoreOpen: () => updateStoreSettings({ isOpen: !storeConfig.isOpen }),
    isOpen: storeConfig.isOpen,
});

const LocalStoreProvider = ({ children }) => {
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

    const updateStoreSettings = (newSettings) => {
        setStoreConfig(prev => ({ ...prev, ...newSettings }));
    };

    return (
        <StoreContext.Provider value={buildValue(storeConfig, updateStoreSettings)}>
            {children}
        </StoreContext.Provider>
    );
};

const RemoteStoreProvider = ({ children }) => {
    // Fechada até o servidor responder, para não aceitar pedido por engano
    const [storeConfig, setStoreConfig] = useState({ ...DEFAULT_CONFIG, isOpen: false });

    const reload = useCallback(
        () =>
            fetchSettings().then(setStoreConfig, (error) =>
                console.error('Falha ao carregar a configuração da loja', error),
            ),
        [],
    );

    useEffect(() => {
        reload();
        return watchTable('store_settings', reload);
    }, [reload]);

    const updateStoreSettings = async (newSettings) => {
        try {
            setStoreConfig(await saveSettings(newSettings));
        } catch (error) {
            console.error('Falha ao salvar a configuração da loja', error);
            toast.error('Não foi possível salvar. Verifique seu acesso e a conexão.');
        }
    };

    return (
        <StoreContext.Provider value={buildValue(storeConfig, updateStoreSettings)}>
            {children}
        </StoreContext.Provider>
    );
};

export const StoreProvider = (props) =>
  isRemote ? <RemoteStoreProvider {...props} /> : <LocalStoreProvider {...props} />;
