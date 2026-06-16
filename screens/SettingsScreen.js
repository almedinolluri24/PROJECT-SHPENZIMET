import React from 'react';
import { Pressable, Text, View, StyleSheet } from 'react-native';

export default function SettingsScreen({ user = {}, onLogout }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Cilësimet</Text>
      <Text style={styles.subtitle}>Preferencat dhe cilësimet e aplikacionit.</Text>
      <View style={styles.card}>
        <Text style={styles.cardLabel}>Emri</Text>
        <Text style={styles.cardValue}>{user?.name || 'Përdorues'}</Text>
      </View>
      <Pressable style={styles.button} onPress={onLogout}>
        <Text style={styles.buttonText}>Dil</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#f7faf9' },
  title: { fontSize: 28, fontWeight: '800', color: '#0f172a' },
  subtitle: { marginTop: 8, color: '#475569', marginBottom: 24 },
  card: { backgroundColor: '#ffffff', borderRadius: 14, padding: 18, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 18 },
  cardLabel: { color: '#64748b', fontWeight: '700' },
  cardValue: { marginTop: 10, color: '#0f172a', fontSize: 20, fontWeight: '900' },
  button: { minHeight: 48, borderRadius: 12, backgroundColor: '#b91c1c', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  buttonText: { color: '#ffffff', fontWeight: '800', fontSize: 16 },
});
