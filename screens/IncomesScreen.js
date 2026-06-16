import React from 'react';
import { FlatList, Pressable, ScrollView, Text, TextInput, View, StyleSheet } from 'react-native';

export default function IncomesScreen({
  form,
  setForm,
  items = [],
  editing,
  onSave,
  onCancel,
  onEdit,
  onDelete,
}) {
  const isEditing = editing?.type === 'income';

  return (
    <FlatList
      contentContainerStyle={styles.container}
      data={items}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>Të Ardhura</Text>
          <Text style={styles.subtitle}>Shto dhe menaxho të ardhurat.</Text>
          <View style={styles.formBox}>
            <TextInput
              style={styles.input}
              keyboardType="decimal-pad"
              placeholder="Shuma"
              value={form.amount}
              onChangeText={(amount) => setForm((current) => ({ ...current, amount }))}
            />
            <TextInput
              style={styles.input}
              placeholder="Përshkrimi"
              value={form.description}
              onChangeText={(description) => setForm((current) => ({ ...current, description }))}
            />
            <TextInput
              style={styles.input}
              placeholder="Data (YYYY-MM-DD)"
              value={form.date}
              onChangeText={(date) => setForm((current) => ({ ...current, date }))}
            />
            <View style={styles.actions}>
              <Pressable style={styles.primaryButton} onPress={onSave}>
                <Text style={styles.primaryText}>{isEditing ? 'Ruaj ndryshimet' : 'Shto'}</Text>
              </Pressable>
              {isEditing && (
                <Pressable style={styles.secondaryButton} onPress={onCancel}>
                  <Text style={styles.secondaryText}>Anulo</Text>
                </Pressable>
              )}
            </View>
          </View>
          <Text style={styles.sectionTitle}>Lista e të ardhurave</Text>
        </View>
      }
      ListEmptyComponent={<Text style={styles.empty}>Nuk ka të dhëna ende.</Text>}
      renderItem={({ item }) => (
        <View style={styles.item}>
          <View>
            <Text style={styles.itemTitle}>{item.description || 'Të ardhura'}</Text>
            <Text style={styles.itemMeta}>{item.date}</Text>
          </View>
          <View style={styles.itemActions}>
            <Text style={[styles.amount, styles.incomeAmount]}>{formatMoney(item.amount)}</Text>
            <Pressable style={styles.smallButton} onPress={() => onEdit(item)}>
              <Text style={styles.smallButtonText}>Edito</Text>
            </Pressable>
            <Pressable style={[styles.smallButton, styles.deleteButton]} onPress={() => onDelete(item.id)}>
              <Text style={styles.deleteText}>Fshij</Text>
            </Pressable>
          </View>
        </View>
      )}
    />
  );
}

function formatMoney(value) {
  return `${Number(value || 0).toFixed(2)} €`;
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 36, backgroundColor: '#f7faf9' },
  header: { marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '800', color: '#0f172a' },
  subtitle: { color: '#475569', marginTop: 6, marginBottom: 18 },
  formBox: { backgroundColor: '#ffffff', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#e2e8f0' },
  input: { minHeight: 48, borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, backgroundColor: '#ffffff', paddingHorizontal: 14, marginBottom: 12, fontSize: 15, color: '#0f172a' },
  actions: { flexDirection: 'row', gap: 10 },
  primaryButton: { flex: 1, minHeight: 48, borderRadius: 10, backgroundColor: '#0f766e', alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#ffffff', fontWeight: '800' },
  secondaryButton: { flex: 1, minHeight: 48, borderRadius: 10, borderWidth: 1, borderColor: '#94a3b8', alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: '#334155', fontWeight: '800' },
  sectionTitle: { marginTop: 18, fontSize: 18, fontWeight: '900', color: '#0f172a' },
  empty: { color: '#64748b', marginTop: 18, fontWeight: '700' },
  item: { backgroundColor: '#ffffff', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 12 },
  itemTitle: { color: '#0f172a', fontWeight: '900', fontSize: 16 },
  itemMeta: { marginTop: 6, color: '#64748b' },
  itemActions: { marginTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' },
  amount: { fontWeight: '900', fontSize: 16 },
  incomeAmount: { color: '#047857' },
  smallButton: { borderRadius: 10, borderWidth: 1, borderColor: '#cbd5e1', paddingHorizontal: 12, paddingVertical: 8 },
  smallButtonText: { color: '#334155', fontWeight: '800' },
  deleteButton: { borderColor: '#fecaca', backgroundColor: '#fef2f2' },
  deleteText: { color: '#b91c1c', fontWeight: '800' },
});
