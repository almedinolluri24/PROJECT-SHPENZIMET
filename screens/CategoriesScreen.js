import React from 'react';
import { FlatList, Text, View, StyleSheet } from 'react-native';

export default function CategoriesScreen({ categories = [] }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Kategoritë</Text>
      <Text style={styles.subtitle}>Menaxho kategori shpenzimesh.</Text>
      <FlatList
        style={styles.list}
        data={categories}
        keyExtractor={(item) => item}
        ListEmptyComponent={<Text style={styles.empty}>Nuk ka kategori të regjistruara.</Text>}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <Text style={styles.itemText}>{item}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#f7faf9' },
  title: { fontSize: 28, fontWeight: '800', color: '#0f172a' },
  subtitle: { marginTop: 8, color: '#475569', marginBottom: 16 },
  list: { backgroundColor: '#ffffff', borderRadius: 14, borderWidth: 1, borderColor: '#e2e8f0' },
  item: { borderBottomWidth: 1, borderBottomColor: '#e2e8f0', padding: 16 },
  itemText: { color: '#0f172a', fontWeight: '700' },
  empty: { color: '#64748b', padding: 16, fontWeight: '700' },
});
