import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useAuth, User } from '../../src/contexts/AuthContext';
import { useColorScheme } from '@/components/useColorScheme';

export default function LoginScreen() {
    const [isFirstAccess, setIsFirstAccess] = useState(true);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const db = useSQLiteContext();
    const { signIn } = useAuth();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    useEffect(() => {
        checkFirstAccess();
    }, [db]);

    const checkFirstAccess = async () => {
        try {
            // Check if any user exists
            const result = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM user');
            if (result && result.count > 0) {
                setIsFirstAccess(false);
            }
        } catch (error) {
            console.error('Error checking user count:', error);
        }
    };

    const handleAuth = async () => {
        if (!email || !password || (isFirstAccess && !name)) {
            Alert.alert('Erro', 'Preencha todos os campos.');
            return;
        }

        try {
            if (isFirstAccess) {
                // Create user
                const result = await db.runAsync(
                    'INSERT INTO user (name, email, password) VALUES (?, ?, ?)',
                    [name, email, password] // Simples password storage for offline usage as requested
                );
                const newUser: User = {
                    id: result.lastInsertRowId,
                    name,
                    email,
                    weight: null,
                    objective: null,
                    calorie_goal: null,
                };
                await signIn(newUser);
            } else {
                // Login local
                const user = await db.getFirstAsync<User>(
                    'SELECT * FROM user WHERE email = ? AND password = ?',
                    [email, password]
                );
                if (user) {
                    await signIn(user);
                } else {
                    Alert.alert('Erro', 'Email ou senha incorretos.');
                }
            }
        } catch (error) {
            console.error('Authentication error:', error);
            Alert.alert('Erro', 'Ocorreu um erro na autenticação.');
        }
    };

    const styles = StyleSheet.create({
        container: {
            flex: 1,
            justifyContent: 'center',
            padding: 24,
            backgroundColor: isDark ? '#121212' : '#F9FAFB',
        },
        title: {
            fontSize: 28,
            fontWeight: 'bold',
            color: isDark ? '#FFFFFF' : '#111827',
            marginBottom: 8,
            textAlign: 'center',
        },
        subtitle: {
            fontSize: 16,
            color: isDark ? '#9CA3AF' : '#6B7280',
            marginBottom: 32,
            textAlign: 'center',
        },
        input: {
            backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
            color: isDark ? '#FFFFFF' : '#111827',
            borderRadius: 12,
            padding: 16,
            marginBottom: 16,
            fontSize: 16,
            borderWidth: 1,
            borderColor: isDark ? '#374151' : '#E5E7EB',
        },
        button: {
            backgroundColor: '#10B981', // Emerald green, common in nutrition apps
            borderRadius: 12,
            padding: 16,
            alignItems: 'center',
            marginTop: 8,
        },
        buttonText: {
            color: '#FFFFFF',
            fontSize: 16,
            fontWeight: 'bold',
        },
    });

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <View>
                <Text style={styles.title}>NutriApp</Text>
                <Text style={styles.subtitle}>
                    {isFirstAccess ? 'Crie sua conta local para começar' : 'Faça login para continuar'}
                </Text>

                {isFirstAccess && (
                    <TextInput
                        style={styles.input}
                        placeholder="Nome Completo"
                        placeholderTextColor={isDark ? '#9CA3AF' : '#9CA3AF'}
                        value={name}
                        onChangeText={setName}
                        autoCapitalize="words"
                    />
                )}

                <TextInput
                    style={styles.input}
                    placeholder="E-mail"
                    placeholderTextColor={isDark ? '#9CA3AF' : '#9CA3AF'}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                />

                <TextInput
                    style={styles.input}
                    placeholder="Senha"
                    placeholderTextColor={isDark ? '#9CA3AF' : '#9CA3AF'}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                />

                <TouchableOpacity style={styles.button} onPress={handleAuth}>
                    <Text style={styles.buttonText}>
                        {isFirstAccess ? 'Criar Conta' : 'Entrar'}
                    </Text>
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
}
