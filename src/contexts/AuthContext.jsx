import React, { createContext, useState, useContext, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { readStorage } from '../utils/storage';
import { isRemote, supabase } from '../services/supabase';
import { getAuthMessage } from './authMessages';

const AuthContext = createContext();

const withoutPassword = (data) => {
  const safe = { ...data };
  delete safe.password;
  delete safe.confirmPassword;
  return safe;
};

// Usuários de teste do modo local. Com o Supabase configurado não são usados.
const MOCK_USERS = {
  ADMIN: {
    email: 'admin@rooster.com',
    password: 'Rooster@2026',
    data: { id: 1, name: 'Admin', role: 'admin' }
  },
  CLIENT: {
    password: 'Rooster@2026', // Generic password for testing
    data: { id: 2, name: 'Cliente Teste', role: 'client' }
  }
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  return useContext(AuthContext);
};

const buildValue = ({ user, isLoading, ...actions }) => ({
  user,
  isAuthenticated: !!user,
  isLoading,
  ...actions,
});

const LocalAuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const storedUser = readStorage('theRoosterUser', null);
    if (!storedUser) return null;
    // Limpa senhas gravadas por versões anteriores
    const safeUser = withoutPassword(storedUser);
    localStorage.setItem('theRoosterUser', JSON.stringify(safeUser));
    return safeUser;
  });
  const [isLoading, setIsLoading] = useState(false);

  const saveUser = (data) => {
    setUser(data);
    localStorage.setItem('theRoosterUser', JSON.stringify(data));
  };

  const login = async (email, password) => {
    setIsLoading(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 800));
    setIsLoading(false);

    let found = null;
    if (email === MOCK_USERS.ADMIN.email && password === MOCK_USERS.ADMIN.password) {
      found = { ...MOCK_USERS.ADMIN.data, email };
    } else if (password === MOCK_USERS.CLIENT.password) {
      found = { ...MOCK_USERS.CLIENT.data, email };
    }
    if (!found) return { success: false, message: 'Credenciais inválidas' };

    saveUser(found);
    return { success: true, user: found };
  };

  const register = async (data) => {
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 800));
    saveUser({ id: uuidv4(), ...withoutPassword(data), role: 'client' });
    setIsLoading(false);
    return { success: true };
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('theRoosterUser');
  };

  const unavailable = async () => ({
    success: false,
    message: 'Recuperação de senha indisponível no modo local.',
  });

  return (
    <AuthContext.Provider value={buildValue({
      user,
      isLoading,
      login,
      register,
      logout,
      requestPasswordReset: unavailable,
      updatePassword: unavailable,
    })}>
      {children}
    </AuthContext.Provider>
  );
};

// O papel vem sempre do banco; sem perfil legível, o acesso é de cliente
const loadUser = async (authUser) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('name, phone, role')
    .eq('id', authUser.id)
    .maybeSingle();
  if (error) console.error('Falha ao carregar o perfil', error);

  return {
    id: authUser.id,
    email: authUser.email,
    name: data?.name || authUser.email,
    phone: data?.phone || '',
    role: data?.role || 'client',
  };
};

const fail = (error) => ({ success: false, message: getAuthMessage(error) });

const RemoteAuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    let latest = 0;

    const apply = async (session) => {
      const request = ++latest;
      const next = session ? await loadUser(session.user) : null;
      // Descarta respostas de uma sessão que já mudou
      if (!active || request !== latest) return;
      setUser(next);
      setIsRestoring(false);
    };

    // O primeiro evento (INITIAL_SESSION) restaura a sessão salva.
    // O setTimeout evita travar o supabase-js ao consultar dentro do callback.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => apply(session), 0);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const run = async (action) => {
    setIsSubmitting(true);
    try {
      return await action();
    } catch (error) {
      console.error('Falha na autenticação', error);
      return fail(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const login = (email, password) =>
    run(async () => {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return fail(error);
      const signedIn = await loadUser(data.user);
      setUser(signedIn);
      return { success: true, user: signedIn };
    });

  const register = ({ name, email, phone, password }) =>
    run(async () => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name, phone },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      });
      if (error) return fail(error);
      if (!data.session) return { success: true, needsConfirmation: true };
      setUser(await loadUser(data.user));
      return { success: true };
    });

  const logout = async () => {
    setUser(null);
    const { error } = await supabase.auth.signOut();
    if (error) console.error('Falha ao sair', error);
  };

  const requestPasswordReset = (email) =>
    run(async () => {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/redefinir-senha`,
      });
      return error ? fail(error) : { success: true };
    });

  const updatePassword = (password) =>
    run(async () => {
      const { error } = await supabase.auth.updateUser({ password });
      return error ? fail(error) : { success: true };
    });

  return (
    <AuthContext.Provider value={buildValue({
      user,
      isLoading: isRestoring || isSubmitting,
      login,
      register,
      logout,
      requestPasswordReset,
      updatePassword,
    })}>
      {children}
    </AuthContext.Provider>
  );
};

export const AuthProvider = (props) =>
  isRemote ? <RemoteAuthProvider {...props} /> : <LocalAuthProvider {...props} />;
