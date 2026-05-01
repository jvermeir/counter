import { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'counters';

function formatDateTime(iso) {
  const d = new Date(iso);
  const date = d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  const time = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  return `${date}  ${time}`;
}

export default function App() {
  const [counters, setCounters] = useState([]);
  const [newName, setNewName] = useState('');
  const [history, setHistory] = useState(null); // { name, entries[] } or null

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((json) => {
      if (json) setCounters(JSON.parse(json));
    });
  }, []);

  const save = useCallback((updated) => {
    setCounters(updated);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }, []);

  const addCounter = () => {
    const name = newName.trim();
    if (!name) return;
    save([...counters, { id: Date.now().toString(), name, value: 0, history: [] }]);
    setNewName('');
  };

  const adjust = (id, delta) => {
    save(
      counters.map((c) => {
        if (c.id !== id) return c;
        const updated = { ...c, value: c.value + delta, history: c.history ?? [] };
        if (delta > 0) updated.history = [...updated.history, new Date().toISOString()];
        return updated;
      })
    );
  };

  const remove = (id) => {
    setCounters((prev) => {
      const updated = prev.filter((c) => c.id !== id);
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const openHistory = (counter) => {
    setHistory({ name: counter.name, entries: counter.history ?? [] });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#f0f4f8" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Text style={styles.title}>Counters</Text>
        <FlatList
          data={counters}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>No counters yet. Add one below.</Text>}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <TouchableOpacity onPress={() => openHistory(item)} style={styles.nameWrap}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.hint}>tap for history</Text>
              </TouchableOpacity>
              <View style={styles.controls}>
                <TouchableOpacity style={styles.btn} onPress={() => adjust(item.id, -1)}>
                  <Text style={styles.btnText}>−</Text>
                </TouchableOpacity>
                <Text style={styles.value}>{item.value}</Text>
                <TouchableOpacity style={[styles.btn, styles.btnPlus]} onPress={() => adjust(item.id, 1)}>
                  <Text style={styles.btnText}>+</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.btnDelete} onPress={() => remove(item.id)}>
                  <Text style={styles.btnDeleteText}>🗑</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
        <View style={styles.addRow}>
          <TextInput
            style={styles.input}
            placeholder="Counter name"
            value={newName}
            onChangeText={setNewName}
            onSubmitEditing={addCounter}
            returnKeyType="done"
          />
          <TouchableOpacity style={styles.addBtn} onPress={addCounter}>
            <Text style={styles.addBtnText}>Add</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      <Modal visible={!!history} animationType="slide" onRequestClose={() => setHistory(null)}>
        <SafeAreaView style={styles.safe}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{history?.name}</Text>
            <TouchableOpacity onPress={() => setHistory(null)} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
          <FlatList
            data={history?.entries ?? []}
            keyExtractor={(_, i) => i.toString()}
            contentContainerStyle={styles.historyList}
            ListEmptyComponent={<Text style={styles.empty}>No increments recorded yet.</Text>}
            renderItem={({ item, index }) => (
              <View style={styles.historyRow}>
                <Text style={styles.historyIndex}>#{(history?.entries.length ?? 0) - index}</Text>
                <Text style={styles.historyTime}>{formatDateTime(item)}</Text>
              </View>
            )}
            inverted
          />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f0f4f8' },
  flex: { flex: 1 },
  title: { fontSize: 28, fontWeight: '700', textAlign: 'center', paddingVertical: 16, color: '#1a202c' },
  list: { paddingHorizontal: 16, paddingBottom: 8 },
  empty: { textAlign: 'center', color: '#a0aec0', marginTop: 40, fontSize: 16 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  nameWrap: { flex: 1 },
  name: { fontSize: 18, fontWeight: '600', color: '#2d3748' },
  hint: { fontSize: 10, color: '#cbd5e0', marginTop: 2 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  btn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPlus: { backgroundColor: '#4299e1' },
  btnDelete: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fed7d7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDeleteText: { fontSize: 18 },
  btnText: { fontSize: 22, fontWeight: '600', color: '#2d3748', lineHeight: 26 },
  value: { fontSize: 24, fontWeight: '700', minWidth: 40, textAlign: 'center', color: '#1a202c' },
  addRow: {
    flexDirection: 'row',
    padding: 16,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  input: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 16,
    backgroundColor: '#f7fafc',
  },
  addBtn: {
    height: 48,
    paddingHorizontal: 20,
    backgroundColor: '#4299e1',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#1a202c' },
  closeBtn: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#e2e8f0', borderRadius: 8 },
  closeBtnText: { fontSize: 14, fontWeight: '600', color: '#4a5568' },
  historyList: { paddingHorizontal: 16, paddingVertical: 8 },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#edf2f7',
    gap: 12,
  },
  historyIndex: { fontSize: 13, fontWeight: '600', color: '#a0aec0', minWidth: 36 },
  historyTime: { fontSize: 15, color: '#2d3748' },
});
