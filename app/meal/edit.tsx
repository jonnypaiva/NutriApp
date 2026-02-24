import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useColorScheme } from '@/components/useColorScheme';
import FontAwesome from '@expo/vector-icons/FontAwesome';

type MealFood = {
    id?: number;
    name: string;
    quantity: string;
    unit: string;
};

export default function EditMealScreen() {
    const { id, dayOfWeek } = useLocalSearchParams<{ id?: string, dayOfWeek?: string }>();
    const isEditing = !!id;

    const [type, setType] = useState('');
    const [time, setTime] = useState('');
    const [notes, setNotes] = useState('');
    const [foods, setFoods] = useState<MealFood[]>([]);

    const db = useSQLiteContext();
    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    useEffect(() => {
        if (isEditing) {
            loadMeal();
        }
    }, [id, db]);

    const loadMeal = async () => {
        try {
            const meal = await db.getFirstAsync<{
                type: string, time: string, notes: string
            }>('SELECT type, time, notes FROM meal WHERE id = ?', [Number(id)]);

            if (meal) {
                setType(meal.type);
                setTime(meal.time);
                setNotes(meal.notes || '');
            }

            const mealFoods = await db.getAllAsync<{
                id: number, name: string, quantity: number, unit: string
            }>('SELECT id, name, quantity, unit FROM meal_food WHERE meal_id = ?', [Number(id)]);

            setFoods(mealFoods.map(f => ({ ...f, quantity: String(f.quantity) })));
        } catch (error) {
            console.error('Error loading meal:', error);
        }
    };

    const addFood = () => {
        setFoods([...foods, { name: '', quantity: '', unit: 'g' }]);
    };

    const removeFood = (index: number) => {
        const newFoods = [...foods];
        newFoods.splice(index, 1);
        setFoods(newFoods);
    };

    const updateFood = (index: number, field: keyof MealFood, value: string) => {
        const newFoods = [...foods];
        newFoods[index] = { ...newFoods[index], [field]: value };
        setFoods(newFoods);
    };

    const saveMeal = async () => {
        if (!type || !time) {
            Alert.alert('Atenção', 'Preencha o tipo de refeição e horário.');
            return;
        }

        try {
            await db.withTransactionAsync(async () => {
                let mealId = Number(id);

                if (isEditing) {
                    await db.runAsync(
                        'UPDATE meal SET type = ?, time = ?, notes = ? WHERE id = ?',
                        [type, time, notes, mealId]
                    );
                    // Delete old foods
                    await db.runAsync('DELETE FROM meal_food WHERE meal_id = ?', [mealId]);
                } else {
                    const result = await db.runAsync(
                        'INSERT INTO meal (day_of_week, type, time, notes) VALUES (?, ?, ?, ?)',
                        [Number(dayOfWeek), type, time, notes]
                    );
                    mealId = result.lastInsertRowId;
                }

                // Insert fresh foods
                for (const food of foods) {
                    if (food.name && food.quantity) {
                        await db.runAsync(
                            'INSERT INTO meal_food (meal_id, name, quantity, unit) VALUES (?, ?, ?, ?)',
                            [mealId, food.name, Number(food.quantity.replace(',', '.')), food.unit]
                        );
                    }
                }
            });

            router.back();
        } catch (error) {
            console.error('Error saving meal:', error);
            Alert.alert('Erro', 'Não foi possível salvar a refeição.');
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
        label: {
            fontSize: 16,
            fontWeight: 'bold',
            color: isDark ? '#FFFFFF' : '#111827',
            marginBottom: 8,
            marginTop: 16,
        },
        input: {
            backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
            color: isDark ? '#FFFFFF' : '#111827',
            borderRadius: 12,
            padding: 14,
            fontSize: 16,
            borderWidth: 1,
            borderColor: isDark ? '#374151' : '#E5E7EB',
        },
        row: {
            flexDirection: 'row',
            gap: 12,
        },
        foodItem: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            marginBottom: 12,
        },
        foodInput: {
            flex: 2,
        },
        qtyInput: {
            flex: 1,
        },
        unitInput: {
            flex: 1,
        },
        removeButton: {
            padding: 10,
        },
        addButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 12,
            marginTop: 8,
            borderWidth: 1,
            borderColor: '#10B981',
            borderStyle: 'dashed',
            borderRadius: 12,
        },
        addButtonText: {
            color: '#10B981',
            fontWeight: 'bold',
            marginLeft: 8,
        },
        saveButton: {
            backgroundColor: '#10B981',
            borderRadius: 12,
            padding: 16,
            alignItems: 'center',
            margin: 16,
        },
        saveButtonText: {
            color: '#FFFFFF',
            fontSize: 16,
            fontWeight: 'bold',
        },
    });

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <ScrollView style={styles.scrollView}>
                <Text style={[styles.label, { marginTop: 0 }]}>Refeição (Ex: Café da manhã)</Text>
                <TextInput
                    style={styles.input}
                    value={type}
                    onChangeText={setType}
                    placeholder="Nome da refeição"
                    placeholderTextColor={isDark ? '#9CA3AF' : '#9CA3AF'}
                />

                <Text style={styles.label}>Horário (Ex: 08:00)</Text>
                <TextInput
                    style={styles.input}
                    value={time}
                    onChangeText={setTime}
                    placeholder="00:00"
                    placeholderTextColor={isDark ? '#9CA3AF' : '#9CA3AF'}
                    keyboardType="numbers-and-punctuation"
                />

                <Text style={styles.label}>Alimentos</Text>
                {foods.map((food, index) => (
                    <View key={index} style={styles.foodItem}>
                        <TextInput
                            style={[styles.input, styles.foodInput]}
                            value={food.name}
                            onChangeText={val => updateFood(index, 'name', val)}
                            placeholder="Alimento"
                            placeholderTextColor={isDark ? '#9CA3AF' : '#9CA3AF'}
                        />
                        <TextInput
                            style={[styles.input, styles.qtyInput]}
                            value={food.quantity}
                            onChangeText={val => updateFood(index, 'quantity', val)}
                            placeholder="Qtd"
                            placeholderTextColor={isDark ? '#9CA3AF' : '#9CA3AF'}
                            keyboardType="decimal-pad"
                        />
                        <TextInput
                            style={[styles.input, styles.unitInput]}
                            value={food.unit}
                            onChangeText={val => updateFood(index, 'unit', val)}
                            placeholder="g/ml"
                            placeholderTextColor={isDark ? '#9CA3AF' : '#9CA3AF'}
                        />
                        <TouchableOpacity style={styles.removeButton} onPress={() => removeFood(index)}>
                            <FontAwesome name="times-circle" size={24} color="#EF4444" />
                        </TouchableOpacity>
                    </View>
                ))}

                <TouchableOpacity style={styles.addButton} onPress={addFood}>
                    <FontAwesome name="plus" size={16} color="#10B981" />
                    <Text style={styles.addButtonText}>Adicionar Alimento</Text>
                </TouchableOpacity>

                <Text style={styles.label}>Observações (Opcional)</Text>
                <TextInput
                    style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
                    value={notes}
                    onChangeText={setNotes}
                    placeholder="Ex: Beber com 200ml de água"
                    placeholderTextColor={isDark ? '#9CA3AF' : '#9CA3AF'}
                    multiline
                />

                <View style={{ height: 40 }} />
            </ScrollView>

            <TouchableOpacity style={styles.saveButton} onPress={saveMeal}>
                <Text style={styles.saveButtonText}>Salvar Refeição</Text>
            </TouchableOpacity>
        </KeyboardAvoidingView>
    );
}
