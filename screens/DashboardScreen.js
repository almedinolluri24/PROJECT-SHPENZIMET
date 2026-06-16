import React from 'react';
import { ScrollView, View, Text, StyleSheet } from 'react-native';

export default function DashboardScreen({ totals = {}, report = {} }) {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Dashboard</Text>
      <Text style={styles.subtitle}>Një përmbledhje e shpejtë e financave tuaja.</Text>
      <View style={styles.cardRow}>
        <View style={[styles.card, styles.incomeCard]}>
          <Text style={styles.cardLabel}>Të ardhura</Text>
          <Text style={styles.cardValue}>{formatMoney(totals.incomeTotal)}</Text>
        </View>
        <View style={[styles.card, styles.expenseCard]}>
          <Text style={styles.cardLabel}>Shpenzime</Text>
          <Text style={styles.cardValue}>{formatMoney(totals.expenseTotal)}</Text>
        </View>
      </View>
      <View style={styles.cardLarge}>
        <Text style={styles.cardLabel}>Bilanci</Text>
        <Text style={styles.cardValue}>{formatMoney(totals.balance)}</Text>
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Raporti mujor</Text>
        <Text style={styles.text}>Muaji: {report?.month || 'Aktual'}</Text>
        <Text style={styles.text}>Të ardhura: {formatMoney(report?.income_total || 0)}</Text>
        <Text style={styles.text}>Shpenzime: {formatMoney(report?.expense_total || 0)}</Text>
        <Text style={styles.text}>Bilanci: {formatMoney(report?.balance || 0)}</Text>
      </View>
    </ScrollView>
  );
}

function formatMoney(value) {
  return `${Number(value || 0).toFixed(2)} €`;
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#f7faf9', minHeight: '100%' },
  title: { fontSize: 28, fontWeight: '800', color: '#0f172a' },
  subtitle: { marginTop: 8, color: '#475569', marginBottom: 20 },
  cardRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  card: { flex: 1, borderRadius: 14, padding: 18, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0' },
  incomeCard: { borderColor: '#047857' },
  expenseCard: { borderColor: '#b91c1c' },
  cardLarge: { borderRadius: 14, padding: 18, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 12 },
  cardLabel: { color: '#64748b', fontWeight: '700' },
  cardValue: { marginTop: 10, fontSize: 24, fontWeight: '900', color: '#0f172a' },
  section: { backgroundColor: '#ffffff', borderRadius: 14, padding: 18, borderWidth: 1, borderColor: '#e2e8f0' },
  sectionTitle: { fontSize: 18, fontWeight: '900', marginBottom: 10, color: '#0f172a' },
  text: { color: '#334155', fontWeight: '700', marginBottom: 8 },
});
