import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, ScrollView, Alert, Dimensions, KeyboardAvoidingView, Platform } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import * as FileSystem from 'expo-file-system';
// @ts-ignore
const { documentDirectory } = FileSystem;
import * as Sharing from 'expo-sharing';
import { BarChart } from 'react-native-chart-kit';
import { useAuth, User } from '../../src/contexts/AuthContext';
import { useColorScheme } from '@/components/useColorScheme';
import FontAwesome from '@expo/vector-icons/FontAwesome';

const screenWidth = Dimensions.get('window').width;

export default function SettingsScreen() {
    const { user, signOut, updateUser } = useAuth();
    const db = useSQLiteContext();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const [name, setName] = useState(user?.name || '');
    const [weight, setWeight] = useState(user?.weight?.toString() || '');
    const [objective, setObjective] = useState(user?.objective || '');
    const [calorieGoal, setCalorieGoal] = useState(user?.calorie_goal?.toString() || '');

    const [weeklyAdherence, setWeeklyAdherence] = useState(0);
    const [perfectDays, setPerfectDays] = useState(0);
    const [chartData, setChartData] = useState<{ labels: string[], datasets: { data: number[] }[] }>({
        labels: ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'],
        datasets: [{ data: [0, 0, 0, 0, 0, 0, 0] }]
    });

    useEffect(() => {
        if (user) {
            loadMetrics();
        }
    }, [user, db]);

    const loadMetrics = async () => {
        try {
            // Calculate last 7 days dates
            const dates = [];
            const labels = [];
            const data = [];
            const dayNames = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
            let perfectCount = 0;
            let totalAdherenceSum = 0;

            for (let i = 6; i >= 0; i--) {
                const d = new Date();
                d.setDate(d.getDate() - i);
                const dateStr = d.toISOString().split('T')[0];
                const dayOfWeek = d.getDay();

                dates.push(dateStr);
                labels.push(dayNames[dayOfWeek]);

                // Get planned meals
                const plannedMeals = await db.getAllAsync<{ id: number }>(
                    'SELECT id FROM meal WHERE day_of_week = ?',
                    [dayOfWeek]
                );

                // Get completed logs
                const completedLogs = await db.getAllAsync<{ id: number }>(
                    'SELECT id FROM consumption_log WHERE date = ? AND status = "completed"',
                    [dateStr]
                );

                const planned = plannedMeals.length;
                const completed = completedLogs.length;

                if (planned > 0) {
                    const adPerc = (completed / planned) * 100;
                    data.push(adPerc);
                    totalAdherenceSum += adPerc;
                    if (adPerc === 100) perfectCount++;
                } else {
                    data.push(0);
                }
            }

            setChartData({ labels, datasets: [{ data }] });
            setPerfectDays(perfectCount);
            setWeeklyAdherence(Math.round(totalAdherenceSum / 7));

        } catch (error) {
            console.error('Error loading metrics:', error);
        }
    };

    const handleSaveProfile = async () => {
        if (!user) return;
        try {
            const w = weight ? Number(weight.replace(',', '.')) : null;
            const c = calorieGoal ? Number(calorieGoal) : null;

            await db.runAsync(
                'UPDATE user SET name = ?, weight = ?, objective = ?, calorie_goal = ? WHERE id = ?',
                [name, w, objective, c, user.id]
            );

            const updatedUser: User = { ...user, name, weight: w, objective, calorie_goal: c };
            await updateUser(updatedUser);
            Alert.alert('Sucesso', 'Perfil atualizado!');
        } catch (error) {
            console.error('Error updating profile:', error);
            Alert.alert('Erro', 'Não foi possível atualizar o perfil.');
        }
    };

    const exportBackup = async () => {
        try {
            const users = await db.getAllAsync('SELECT * FROM user');
            const meals = await db.getAllAsync('SELECT * FROM meal');
            const mealFoods = await db.getAllAsync('SELECT * FROM meal_food');
            const logs = await db.getAllAsync('SELECT * FROM consumption_log');

            const backupData = {
                users, meals, mealFoods, logs, exportDate: new Date().toISOString()
            };

            // @ts-ignore - documentDirectory exists at runtime in Expo
            if (!FileSystem.documentDirectory) {
                throw new Error('Directory not available');
            }
            // @ts-ignore
            const fileUri = `${FileSystem.documentDirectory}nutriapp_backup.json`;
            await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(backupData));

            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(fileUri);
            } else {
                Alert.alert('Erro', 'Compartilhamento não disponível neste dispositivo.');
            }
        } catch (error) {
            console.error('Error exporting backup:', error);
            Alert.alert('Erro', 'Falha ao exportar backup.');
        }
    };

    const styles = StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: isDark ? '#121212' : '#F9FAFB',
        },
        scrollView: {
            padding: 16,
        },
        sectionTitle: {
            fontSize: 20,
            fontWeight: 'bold',
            color: isDark ? '#FFFFFF' : '#111827',
            marginBottom: 16,
            marginTop: 24,
        },
        metricsContainer: {
            flexDirection: 'row',
            gap: 16,
            marginBottom: 24,
        },
        metricCard: {
            flex: 1,
            backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
            borderRadius: 12,
            padding: 16,
            elevation: 2,
            alignItems: 'center',
        },
        metricValue: {
            fontSize: 28,
            fontWeight: 'bold',
            color: '#10B981',
            marginVertical: 4,
        },
        metricLabel: {
            fontSize: 14,
            color: isDark ? '#9CA3AF' : '#6B7280',
            textAlign: 'center',
        },
        chartContainer: {
            backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
            borderRadius: 12,
            padding: 16,
            elevation: 2,
            alignItems: 'center',
        },
        input: {
            backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
            color: isDark ? '#FFFFFF' : '#111827',
            borderRadius: 12,
            padding: 16,
            marginBottom: 12,
            borderWidth: 1,
            borderColor: isDark ? '#374151' : '#E5E7EB',
        },
        button: {
            backgroundColor: '#10B981',
            borderRadius: 12,
            padding: 16,
            alignItems: 'center',
            marginTop: 8,
        },
        buttonText: {
            color: '#FFFFFF',
            fontWeight: 'bold',
            fontSize: 16,
        },
        dangerButton: {
            backgroundColor: 'transparent',
            borderWidth: 1,
            borderColor: '#EF4444',
            borderRadius: 12,
            padding: 16,
            alignItems: 'center',
            marginTop: 24,
            marginBottom: 40,
        },
        dangerButtonText: {
            color: '#EF4444',
            fontWeight: 'bold',
            fontSize: 16,
        },
        backupButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: isDark ? '#374151' : '#E5E7EB',
            borderRadius: 12,
            padding: 16,
            marginTop: 16,
        },
        backupButtonText: {
            color: isDark ? '#FFFFFF' : '#111827',
            fontWeight: 'bold',
            marginLeft: 8,
        },
    });

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.scrollView}>
                    <Text style={[styles.sectionTitle, { marginTop: 0 }]}>Métricas (Últ. 7 dias)</Text>

                    <View style={styles.metricsContainer}>
                        <View style={styles.metricCard}>
                            <FontAwesome name="line-chart" size={24} color="#10B981" />
                            <Text style={styles.metricValue}>{weeklyAdherence}%</Text>
                            <Text style={styles.metricLabel}>Média Semanal</Text>
                        </View>
                        <View style={styles.metricCard}>
                            <FontAwesome name="star" size={24} color="#10B981" />
                            <Text style={styles.metricValue}>{perfectDays}</Text>
                            <Text style={styles.metricLabel}>Dias 100%</Text>
                        </View>
                    </View>

                    <View style={styles.chartContainer}>
                        <BarChart
                            data={chartData}
                            width={screenWidth - 64}
                            height={220}
                            yAxisLabel=""
                            yAxisSuffix="%"
                            chartConfig={{
                                backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
                                backgroundGradientFrom: isDark ? '#1F2937' : '#FFFFFF',
                                backgroundGradientTo: isDark ? '#1F2937' : '#FFFFFF',
                                decimalPlaces: 0,
                                color: (opacity = 1) => `rgba(16, 185, 129, ${opacity})`,
                                labelColor: (opacity = 1) => isDark ? `rgba(255, 255, 255, ${opacity})` : `rgba(17, 24, 39, ${opacity})`,
                                barPercentage: 0.5,
                            }}
                            style={{ marginVertical: 8, borderRadius: 16 }}
                        />
                    </View>

                    <Text style={styles.sectionTitle}>Perfil Corporal</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Nome Completo"
                        placeholderTextColor={isDark ? '#9CA3AF' : '#9CA3AF'}
                        value={name}
                        onChangeText={setName}
                    />
                    <TextInput
                        style={styles.input}
                        placeholder="Peso (kg)"
                        placeholderTextColor={isDark ? '#9CA3AF' : '#9CA3AF'}
                        keyboardType="decimal-pad"
                        value={weight}
                        onChangeText={setWeight}
                    />
                    <TextInput
                        style={styles.input}
                        placeholder="Objetivo (Ex: Hipertrofia)"
                        placeholderTextColor={isDark ? '#9CA3AF' : '#9CA3AF'}
                        value={objective}
                        onChangeText={setObjective}
                    />
                    <TextInput
                        style={styles.input}
                        placeholder="Meta Calórica (kcal)"
                        placeholderTextColor={isDark ? '#9CA3AF' : '#9CA3AF'}
                        keyboardType="number-pad"
                        value={calorieGoal}
                        onChangeText={setCalorieGoal}
                    />

                    <TouchableOpacity style={styles.button} onPress={handleSaveProfile}>
                        <Text style={styles.buttonText}>Salvar Perfil</Text>
                    </TouchableOpacity>

                    <Text style={styles.sectionTitle}>Avançado</Text>

                    <TouchableOpacity style={styles.backupButton} onPress={exportBackup}>
                        <FontAwesome name="download" size={20} color={isDark ? '#FFFFFF' : '#111827'} />
                        <Text style={styles.backupButtonText}>Exportar Backup (JSON)</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.dangerButton} onPress={signOut}>
                        <Text style={styles.dangerButtonText}>Sair da Conta</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}
