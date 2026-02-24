import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, FlatList, TouchableOpacity, Alert } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useRouter } from 'expo-router';
import { useColorScheme } from '@/components/useColorScheme';
import FontAwesome from '@expo/vector-icons/FontAwesome';

const DAYS_OF_WEEK = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

type Meal = {
    id: number;
    day_of_week: number;
    type: string;
    time: string;
};

export default function PlanScreen() {
    const [selectedDay, setSelectedDay] = useState(new Date().getDay());
    const [meals, setMeals] = useState<Meal[]>([]);

    const db = useSQLiteContext();
    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    useEffect(() => {
        loadMeals();
    }, [selectedDay, db]);

    const loadMeals = async () => {
        try {
            const result = await db.getAllAsync<Meal>(
                'SELECT * FROM meal WHERE day_of_week = ? ORDER BY time',
                [selectedDay]
            );
            setMeals(result);
        } catch (error) {
            console.error('Error loading meals:', error);
        }
    };

    const deleteMeal = async (id: number) => {
        Alert.alert(
            'Excluir Refeição',
            'Tem certeza que deseja excluir esta refeição?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Excluir',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await db.runAsync('DELETE FROM meal WHERE id = ?', [id]);
                            loadMeals();
                        } catch (error) {
                            console.error('Error deleting meal:', error);
                        }
                    }
                }
            ]
        );
    };

    const styles = StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: isDark ? '#121212' : '#F9FAFB',
        },
        daysScroll: {
            paddingHorizontal: 16,
            paddingVertical: 12,
            backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
            maxHeight: 60,
            borderBottomWidth: 1,
            borderBottomColor: isDark ? '#374151' : '#E5E7EB',
        },
        dayBubble: {
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: 20,
            backgroundColor: isDark ? '#374151' : '#E5E7EB',
            marginRight: 8,
        },
        dayBubbleSelected: {
            backgroundColor: '#10B981',
        },
        dayText: {
            color: isDark ? '#D1D5DB' : '#374151',
            fontWeight: 'bold',
        },
        dayTextSelected: {
            color: '#FFFFFF',
        },
        content: {
            flex: 1,
            padding: 16,
        },
        header: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
        },
        title: {
            fontSize: 20,
            fontWeight: 'bold',
            color: isDark ? '#FFFFFF' : '#111827',
        },
        addButton: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#10B981',
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: 8,
        },
        addButtonText: {
            color: '#FFFFFF',
            fontWeight: 'bold',
            marginLeft: 4,
        },
        mealCard: {
            backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
            borderRadius: 12,
            padding: 16,
            marginBottom: 12,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
        },
        mealInfo: {
            flex: 1,
        },
        mealTime: {
            fontSize: 18,
            fontWeight: 'bold',
            color: isDark ? '#FFFFFF' : '#111827',
        },
        mealType: {
            fontSize: 14,
            color: isDark ? '#9CA3AF' : '#6B7280',
            marginTop: 2,
        },
        actions: {
            flexDirection: 'row',
            gap: 16,
        },
        emptyState: {
            alignItems: 'center',
            marginTop: 40,
        },
        emptyText: {
            color: isDark ? '#9CA3AF' : '#6B7280',
            marginTop: 12,
            textAlign: 'center',
        },
    });

    return (
        <View style={styles.container}>
            {/* Selector Day of Week */}
            <View style={styles.daysScroll}>
                <FlatList
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    data={DAYS_OF_WEEK}
                    keyExtractor={(item, index) => index.toString()}
                    renderItem={({ item, index }) => (
                        <TouchableOpacity
                            style={[styles.dayBubble, selectedDay === index && styles.dayBubbleSelected]}
                            onPress={() => setSelectedDay(index)}
                        >
                            <Text style={[styles.dayText, selectedDay === index && styles.dayTextSelected]}>
                                {item.slice(0, 3)}
                            </Text>
                        </TouchableOpacity>
                    )}
                />
            </View>

            <View style={styles.content}>
                <View style={styles.header}>
                    <Text style={styles.title}>{DAYS_OF_WEEK[selectedDay]}</Text>
                    <TouchableOpacity
                        style={styles.addButton}
                        onPress={() => router.push({ pathname: '/meal/edit', params: { dayOfWeek: selectedDay } })}
                    >
                        <FontAwesome name="plus" size={14} color="#FFF" />
                        <Text style={styles.addButtonText}>Nova Refeição</Text>
                    </TouchableOpacity>
                </View>

                {meals.length === 0 ? (
                    <View style={styles.emptyState}>
                        <FontAwesome name="list-alt" size={48} color={isDark ? '#374151' : '#D1D5DB'} />
                        <Text style={styles.emptyText}>Nenhuma refeição cadastrada para {DAYS_OF_WEEK[selectedDay].toLowerCase()}.</Text>
                    </View>
                ) : (
                    <FlatList
                        data={meals}
                        keyExtractor={item => item.id.toString()}
                        renderItem={({ item }) => (
                            <View style={styles.mealCard}>
                                <View style={styles.mealInfo}>
                                    <Text style={styles.mealTime}>{item.time}</Text>
                                    <Text style={styles.mealType}>{item.type}</Text>
                                </View>
                                <View style={styles.actions}>
                                    <TouchableOpacity onPress={() => router.push({ pathname: '/meal/edit', params: { id: item.id } })}>
                                        <FontAwesome name="pencil" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                                    </TouchableOpacity>
                                    <TouchableOpacity onPress={() => deleteMeal(item.id)}>
                                        <FontAwesome name="trash" size={20} color="#EF4444" />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}
                    />
                )}
            </View>
        </View>
    );
}
