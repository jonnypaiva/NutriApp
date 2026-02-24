import React, { createContext, useState, useEffect, useContext } from 'react';
import { useSQLiteContext } from 'expo-sqlite';

export type User = {
    id: number;
    name: string;
    email: string;
    weight: number | null;
    objective: string | null;
    calorie_goal: number | null;
};

interface AuthContextData {
    user: User | null;
    signIn: (user: User) => Promise<void>;
    signOut: () => Promise<void>;
    updateUser: (user: User) => Promise<void>;
    isLoading: boolean;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // In a real app we might load user session from AsyncStorage here. 
    // For this offline app, we could check if a user exists in DB and auto-login 
    // if we don't care about asking password every time, but for security, 
    // let's just make them login if there's no persisted session, or just auto-login the first user found since it's personal.
    // We'll implement auto-login for simplicity if a user exists.
    const db = useSQLiteContext();

    useEffect(() => {
        const checkUser = async () => {
            try {
                const result = await db.getFirstAsync<User>('SELECT * FROM user LIMIT 1');
                if (result) {
                    setUser(result);
                }
            } catch (error) {
                console.error('Error checking user:', error);
            } finally {
                setIsLoading(false);
            }
        };

        checkUser();
    }, [db]);

    const signIn = async (loggedUser: User) => {
        setUser(loggedUser);
    };

    const signOut = async () => {
        setUser(null);
    };

    const updateUser = async (updatedUser: User) => {
        setUser(updatedUser);
    };

    return (
        <AuthContext.Provider value={{ user, signIn, signOut, updateUser, isLoading }}>
            {children}
        </AuthContext.Provider>
    );
};

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
