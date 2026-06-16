import React from 'react';
import { ScrollView, View, Text, StyleSheet } from 'react-native';

export default function ReportsScreen({ report = {} }) {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Raporte</Text>
      <Text style={styles.subtitle}>Shih përmbledhjen mujore dhe kategoritë kryesore.</Text>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Muaji</Text>
        <Text style={styles.cardValue}>{report?.month || 'Aktual'}</Text>
        <Text style={styles.cardText}>Të ardhura: {formatMoney(report?.income_total || 0)}</Text>
        <Text style={styles.cardText}>Shpenzime: {formatMoney(report?.expense_total || 0)}</Text>
        <Text style={styles.cardText}>Bilanci: {formatMoney(report?.balance || 0)}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Sipas kategorive</Text>
        {(report?.by_category || []).length === 0 ? (
          <Text style={styles.empty}>Nuk ka ende shpenzime për këtë muaj.</Text>
        ) : (
          report.by_category.map((item) => (
            <View key={item.category} style={styles.row}>
              <Text style={styles.rowLabel}>{item.category}</Text>
              <Text style={styles.rowValue}>{formatMoney(item.total)}</Text>
            </View>
          ))
        )}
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
  card: { backgroundColor: '#ffffff', borderRadius: 14, padding: 18, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 16 },
  cardLabel: { color: '#64748b', fontWeight: '700' },
  cardValue: { marginTop: 6, fontSize: 22, fontWeight: '900', color: '#0f172a' },
  cardText: { marginTop: 8, color: '#334155', fontWeight: '700' },
  section: { backgroundColor: '#ffffff', borderRadius: 14, padding: 18, borderWidth: 1, borderColor: '#e2e8f0' },
  sectionTitle: { fontSize: 18, fontWeight: '900', marginBottom: 12, color: '#0f172a' },
  empty: { color: '#64748b', fontWeight: '700' },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  rowLabel: { color: '#334155', fontWeight: '700' },
  rowValue: { color: '#0f766e', fontWeight: '900' },
});
