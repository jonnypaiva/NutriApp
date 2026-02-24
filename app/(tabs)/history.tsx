import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, FlatList, TouchableOpacity } from 'react-native';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { useSQLiteContext } from 'expo-sqlite';
import { useColorScheme } from '@/components/useColorScheme';
import FontAwesome from '@expo/vector-icons/FontAwesome';

// Configuração em PT-BR para o Calendário
LocaleConfig.locales['pt-br'] = {
    monthNames: ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'],
    monthNamesShort: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
    dayNames: ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'],
    dayNamesShort: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
    today: 'Hoje'
};
LocaleConfig.defaultLocale = 'pt-br';

type HistoryMeal = {
    id: number;
    type: string;
    time: string;
    consumed: boolean;
    consumedTime?: string;
};

export default function HistoryScreen() {
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [meals, setMeals] = useState<HistoryMeal[]>([]);
    const [adherence, setAdherence] = useState(0);

    const db = useSQLiteContext();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    useEffect(() => {
        loadHistoryForDate(selectedDate);
    }, [selectedDate, db]);

    const loadHistoryForDate = async (dateStr: string) => {
        try {
            // Obter dia da semana de uma data no formato YYYY-MM-DD
            const dateObj = new Date(dateStr + 'T00:00:00'); // Fuso horário local
            const dayOfWeek = dateObj.getDay();

            // Buscar refeições planejadas para este dia da semana
            const plannedMeals = await db.getAllAsync<{ id: number, type: string, time: string }>(
                'SELECT id, type, time FROM meal WHERE day_of_week = ? ORDER BY time',
                [dayOfWeek]
            );

            // Buscar log de consumo para esta data
            const logs = await db.getAllAsync<{ meal_id: number, consumed_time: string, status: string }>(
                'SELECT meal_id, consumed_time, status FROM consumption_log WHERE date = ?',
                [dateStr]
            );

            const logMap = new Map(logs.map(log => [log.meal_id, log]));

            const historyData: HistoryMeal[] = plannedMeals.map(meal => {
                const log = logMap.get(meal.id);
                return {
                    id: meal.id,
                    type: meal.type,
                    time: meal.time,
                    consumed: log?.status === 'completed',
                    consumedTime: log?.consumed_time,
                };
            });

            setMeals(historyData);

            // Calcular aderência
            if (historyData.length > 0) {
                const consumedCount = historyData.filter(m => m.consumed).length;
                setAdherence(Math.round((consumedCount / historyData.length) * 100));
            } else {
                setAdherence(0);
            }

        } catch (error) {
            console.error('Error loading history:', error);
        }
    };

    const styles = StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: isDark ? '#121212' : '#F9FAFB',
        },
        adherenceCard: {
            margin: 16,
            backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
            borderRadius: 12,
            padding: 16,
            elevation: 2,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
        },
        adherenceTitle: {
            fontSize: 16,
            color: isDark ? '#9CA3AF' : '#6B7280',
        },
        adherenceValue: {
            fontSize: 24,
            fontWeight: 'bold',
            color: adherence === 100 ? '#10B981' : (adherence > 50 ? '#F59E0B' : '#EF4444'),
        },
        listHeader: {
            paddingHorizontal: 16,
            paddingBottom: 8,
            fontSize: 18,
            fontWeight: 'bold',
            color: isDark ? '#FFFFFF' : '#111827',
        },
        mealItem: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
            padding: 16,
            marginHorizontal: 16,
            marginBottom: 12,
            borderRadius: 12,
        },
        mealIndicator: {
            width: 12,
            height: 12,
            borderRadius: 6,
            marginRight: 16,
        },
        mealInfo: {
            flex: 1,
        },
        mealType: {
            fontSize: 16,
            fontWeight: 'bold',
            color: isDark ? '#FFFFFF' : '#111827',
        },
        mealTime: {
            fontSize: 14,
            color: isDark ? '#9CA3AF' : '#6B7280',
            marginTop: 2,
        },
        emptyState: {
            alignItems: 'center',
            padding: 32,
        },
        emptyText: {
            color: isDark ? '#9CA3AF' : '#6B7280',
            marginTop: 12,
            textAlign: 'center',
        },
    });

    return (
        <View style={styles.container}>
            <Calendar
                current={selectedDate}
                onDayPress={(day: any) => {
                    setSelectedDate(day.dateString);
                }}
                firstDay={0}
                theme={{
                    backgroundColor: isDark ? '#121212' : '#F9FAFB',
                    calendarBackground: isDark ? '#1F2937' : '#FFFFFF',
                    textSectionTitleColor: isDark ? '#9CA3AF' : '#6B7280',
                    selectedDayBackgroundColor: '#10B981',
                    selectedDayTextColor: '#ffffff',
                    todayTextColor: '#10B981',
                    dayTextColor: isDark ? '#D1D5DB' : '#374151',
                    textDisabledColor: isDark ? '#374151' : '#D1D5DB',
                    monthTextColor: isDark ? '#FFFFFF' : '#111827',
                    arrowColor: '#10B981',
                }}
                markedDates={{
                    [selectedDate]: { selected: true, selectedColor: '#10B981' }
                }}
            />

            <View style={styles.adherenceCard}>
                <View>
                    <Text style={styles.adherenceTitle}>Aderência do dia</Text>
                    <Text style={{ color: isDark ? '#D1D5DB' : '#374151', marginTop: 4 }}>
                        {selectedDate.split('-').reverse().join('/')}
                    </Text>
                </View>
                <Text style={styles.adherenceValue}>{adherence}%</Text>
            </View>

            <Text style={styles.listHeader}>Refeições Planejadas</Text>

            {meals.length === 0 ? (
                <View style={styles.emptyState}>
                    <FontAwesome name="bed" size={48} color={isDark ? '#374151' : '#D1D5DB'} />
                    <Text style={styles.emptyText}>Nenhuma refeição planejada para este dia da semana.</Text>
                </View>
            ) : (
                <FlatList
                    data={meals}
                    keyExtractor={item => item.id.toString()}
                    renderItem={({ item }) => (
                        <View style={styles.mealItem}>
                            <View
                                style={[
                                    styles.mealIndicator,
                                    { backgroundColor: item.consumed ? '#10B981' : '#EF4444' }
                                ]}
                            />
                            <View style={styles.mealInfo}>
                                <Text style={styles.mealType}>{item.type}</Text>
                                <Text style={styles.mealTime}>
                                    Planejado: {item.time} {item.consumed && item.consumedTime ? `• Realizado: ${item.consumedTime}` : ''}
                                </Text>
                            </View>
                            {item.consumed ? (
                                <FontAwesome name="check-circle" size={24} color="#10B981" />
                            ) : (
                                <FontAwesome name="times-circle" size={24} color="#EF4444" />
                            )}
                        </View>
                    )}
                />
            )}
        </View>
    );
}
