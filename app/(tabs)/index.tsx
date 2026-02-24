import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, FlatList, TouchableOpacity, Alert } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import * as Notifications from 'expo-notifications';
import { requestPermissionsAsync, scheduleWaterReminders, scheduleMealReminders } from '../../src/services/notifications';
import { useAuth } from '../../src/contexts/AuthContext';
import { useColorScheme } from '@/components/useColorScheme';
import FontAwesome from '@expo/vector-icons/FontAwesome';

// Types (typically these would be in a types.ts file)
type MealFood = {
  id: number;
  name: string;
  quantity: number;
  unit: string;
};

type Meal = {
  id: number;
  day_of_week: number;
  type: string;
  time: string;
  notes: string;
  foods?: MealFood[];
  consumed?: boolean;
};

export default function DashboardScreen() {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [progress, setProgress] = useState(0);

  const db = useSQLiteContext();
  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const today = new Date();
  const dayOfWeek = today.getDay(); // 0-6
  const dateString = today.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

  useEffect(() => {
    loadMealsForToday();
    setupNotifications();
  }, [db]);

  const setupNotifications = async () => {
    const granted = await requestPermissionsAsync();
    if (granted) {
      // Water is scheduled daily (independent of current DB data, but we can call it once easily here)
      // Actually doing it on every load isn't bad because it clears and recreates.
      await scheduleWaterReminders();
    }
  };

  const loadMealsForToday = async () => {
    try {
      const todayISO = today.toISOString().split('T')[0];

      // Fetch meals for current day of week
      const result = await db.getAllAsync<Meal>(
        'SELECT * FROM meal WHERE day_of_week = ? ORDER BY time',
        [dayOfWeek]
      );

      const mealsWithStatus = await Promise.all(result.map(async (meal) => {
        // Fetch foods
        const foods = await db.getAllAsync<MealFood>('SELECT * FROM meal_food WHERE meal_id = ?', [meal.id]);

        // Fetch consumption status
        const log = await db.getFirstAsync<{ status: string }>('SELECT status FROM consumption_log WHERE date = ? AND meal_id = ?', [todayISO, meal.id]);

        return { ...meal, foods, consumed: log?.status === 'completed' };
      }));

      setMeals(mealsWithStatus);

      // We should really schedule all meals for the week, not just today's.
      // Let's do that quickly to ensure the user gets alerts for tomorrow's meals too.
      // But we need to make sure permissions are granted.
      Notifications.getPermissionsAsync().then(async (perm) => {
        if (perm.status === 'granted') {
          const allMeals = await db.getAllAsync<{ id: number, type: string, time: string, day_of_week: number }>('SELECT id, type, time, day_of_week FROM meal');
          await scheduleMealReminders(allMeals);
        }
      });

      // Calculo do progresso
      if (mealsWithStatus.length > 0) {
        const consumedCount = mealsWithStatus.filter(m => m.consumed).length;
        setProgress((consumedCount / mealsWithStatus.length) * 100);
      } else {
        setProgress(0);
      }
    } catch (error) {
      console.error('Error loading daily meals:', error);
    }
  };

  const markAsConsumed = async (mealId: number, isConsumed: boolean) => {
    if (isConsumed) return; // Se já consumiu, não faz nada por enquanto (ou poderia permitir desmarcar)

    const todayISO = today.toISOString().split('T')[0];
    const timeNow = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    try {
      await db.runAsync(
        'INSERT OR REPLACE INTO consumption_log (date, meal_id, consumed_time, status) VALUES (?, ?, ?, ?)',
        [todayISO, mealId, timeNow, 'completed']
      );
      loadMealsForToday(); // Reload
    } catch (error) {
      console.error('Error marking meal consumed:', error);
      Alert.alert('Erro', 'Não foi possível registrar a refeição.');
    }
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#121212' : '#F9FAFB',
      padding: 16,
    },
    header: {
      marginBottom: 24,
    },
    greeting: {
      fontSize: 24,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#111827',
    },
    dateText: {
      fontSize: 16,
      color: isDark ? '#9CA3AF' : '#6B7280',
      textTransform: 'capitalize',
      marginTop: 4,
    },
    progressContainer: {
      marginVertical: 16,
      backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
      borderRadius: 12,
      padding: 16,
      elevation: 2,
    },
    progressHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    progressTitle: {
      fontSize: 16,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#111827',
    },
    progressText: {
      fontSize: 16,
      fontWeight: 'bold',
      color: '#10B981',
    },
    progressBarBackground: {
      height: 10,
      backgroundColor: isDark ? '#374151' : '#E5E7EB',
      borderRadius: 5,
      overflow: 'hidden',
    },
    progressBarFill: {
      height: '100%',
      backgroundColor: '#10B981',
      borderRadius: 5,
    },
    emptyState: {
      alignItems: 'center',
      marginTop: 40,
    },
    emptyText: {
      fontSize: 16,
      color: isDark ? '#9CA3AF' : '#6B7280',
      marginTop: 12,
      textAlign: 'center',
    },
    mealCard: {
      backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
      borderRadius: 12,
      padding: 16,
      marginBottom: 16,
      borderLeftWidth: 4,
      borderLeftColor: '#10B981',
    },
    mealHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    mealTimeTypeContainer: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    mealTime: {
      fontSize: 16,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#111827',
      marginRight: 8,
    },
    mealType: {
      fontSize: 16,
      color: isDark ? '#D1D5DB' : '#374151',
    },
    foodItem: {
      fontSize: 14,
      color: isDark ? '#9CA3AF' : '#6B7280',
      marginLeft: 4,
      marginTop: 2,
    },
    consumedButton: {
      backgroundColor: '#10B981',
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 8,
    },
    consumedButtonDisabled: {
      backgroundColor: isDark ? '#374151' : '#E5E7EB',
    },
    consumedButtonText: {
      color: '#FFFFFF',
      fontWeight: 'bold',
      fontSize: 14,
    },
  });

  const renderMeal = ({ item }: { item: Meal }) => (
    <View style={[styles.mealCard, item.consumed && { borderLeftColor: isDark ? '#374151' : '#E5E7EB', opacity: 0.7 }]}>
      <View style={styles.mealHeader}>
        <View style={styles.mealTimeTypeContainer}>
          <Text style={styles.mealTime}>{item.time}</Text>
          <Text style={styles.mealType}>{item.type}</Text>
        </View>
        <TouchableOpacity
          style={[styles.consumedButton, item.consumed && styles.consumedButtonDisabled]}
          onPress={() => markAsConsumed(item.id, !!item.consumed)}
          disabled={item.consumed}
        >
          <Text style={[styles.consumedButtonText, item.consumed && { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
            {item.consumed ? 'Concluído' : 'Concluir'}
          </Text>
        </TouchableOpacity>
      </View>
      <View>
        {item.foods?.map(f => (
          <Text key={f.id} style={styles.foodItem}>
            • {f.quantity}{f.unit} {f.name}
          </Text>
        ))}
        {(!item.foods || item.foods.length === 0) && (
          <Text style={styles.foodItem}>Nenhum alimento cadastrado.</Text>
        )}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.greeting}>Olá, {user?.name?.split(' ')[0] || 'Usuário'}!</Text>
        <Text style={styles.dateText}>{dateString}</Text>
      </View>

      <View style={styles.progressContainer}>
        <View style={styles.progressHeader}>
          <Text style={styles.progressTitle}>Progresso Diário</Text>
          <Text style={styles.progressText}>{Math.round(progress)}%</Text>
        </View>
        <View style={styles.progressBarBackground}>
          <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
        </View>
      </View>

      {meals.length === 0 ? (
        <View style={styles.emptyState}>
          <FontAwesome name="calendar-times-o" size={64} color={isDark ? '#374151' : '#D1D5DB'} />
          <Text style={styles.emptyText}>Você não tem refeições planejadas para hoje. Vá em "Plano" para configurar.</Text>
        </View>
      ) : (
        <FlatList
          data={meals}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderMeal}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}
