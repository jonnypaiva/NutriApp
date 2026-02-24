import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

export async function requestPermissionsAsync() {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }
    return finalStatus === 'granted';
}

export async function scheduleWaterReminders() {
    // Cancela alertas de água anteriores para recriar
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const notif of scheduled) {
        if (notif.content.data?.type === 'water') {
            await Notifications.cancelScheduledNotificationAsync(notif.identifier);
        }
    }

    // Notificações de hora em hora das 08:00 às 20:00
    for (let hour = 8; hour <= 20; hour += 2) {
        await Notifications.scheduleNotificationAsync({
            content: {
                title: "Hora de beber água! 💧",
                body: "Mantenha-se hidratado para alcançar seus resultados.",
                data: { type: 'water' },
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DAILY,
                hour: hour,
                minute: 0,
            },
        });
    }
}

export async function scheduleMealReminders(meals: { type: string, time: string, id: number, day_of_week: number }[]) {
    // Cancelar apenas as refeições planejadas
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const notif of scheduled) {
        if (notif.content.data?.type === 'meal') {
            await Notifications.cancelScheduledNotificationAsync(notif.identifier);
        }
    }

    for (const meal of meals) {
        const [h, m] = meal.time.split(':').map(Number);
        if (!isNaN(h) && !isNaN(m)) {
            // expo-notifications weekly trigger requires Sunday = 1 to Saturday = 7.
            // JS Date getDay() returns 0 for Sunday, 6 for Saturday.
            const weekday = meal.day_of_week + 1;

            await Notifications.scheduleNotificationAsync({
                content: {
                    title: `Sua refeição: ${meal.type} 🍽️`,
                    body: "Não esqueça de marcar como concluído no aplicativo!",
                    data: { type: 'meal', id: meal.id },
                },
                trigger: {
                    type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
                    weekday: weekday,
                    hour: h,
                    minute: m,
                },
            });
        }
    }
}
