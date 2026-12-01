import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  StyleSheet, Text, View, TextInput, TouchableOpacity,
  ActivityIndicator, ScrollView, SafeAreaView, StatusBar, Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { API_URL } from './src/config';

const Stack = createNativeStackNavigator();

function getQuestionImage(question) {
  const value = question?.imagem || question?.caminho || question?.img || '';
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  return `${API_URL.replace(/\/$/, '')}/${String(value).replace(/^\//, '')}`;
}

async function api(path, options = {}) {
  const token = await AsyncStorage.getItem('jwtToken');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };
  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.mensagem || data.erro || `Erro ${res.status}`);
  }
  return data;
}

function LoginScreen({ navigation, setToken }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    if (!email.trim() || !password.trim()) {
      setError('Preencha e-mail e senha.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const data = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password: password.trim() }),
      });
      if (data.sucesso && data.token) {
        await AsyncStorage.setItem('jwtToken', data.token);
        setToken(data.token);
        navigation.replace('Home');
      } else {
        setError(data.mensagem || 'Falha no login.');
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0f172a" />
      <View style={styles.header}>
        <Text style={styles.brand}>HC</Text>
        <Text style={styles.title}>Hub do Conhecimento</Text>
        <Text style={styles.subtitle}>Matemática com ritmo de prova</Text>
      </View>
      <View style={styles.form}>
        <Text style={styles.label}>Entrar</Text>
        <TextInput
          style={styles.input}
          placeholder="E-mail"
          placeholderTextColor="#94a3b8"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder="Senha"
          placeholderTextColor="#94a3b8"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <TouchableOpacity style={styles.button} onPress={submit} disabled={busy}>
          {busy ? <ActivityIndicator color="#0f172a" /> : <Text style={styles.buttonText}>Entrar</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function HomeScreen({ navigation, setToken }) {
  const [questoes, setQuestoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api('/busca');
      setQuestoes(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function logout() {
    await AsyncStorage.removeItem('jwtToken');
    setToken('');
    navigation.replace('Login');
  }

  const topicos = questoes.reduce((acc, q) => {
    const t = q.topico || q.nome_t || 'Sem tópico';
    acc[t] = (acc[t] || 0) + 1;
    return acc;
  }, {});

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.topTitle}>Hub do Conhecimento</Text>
        <TouchableOpacity onPress={logout}><Text style={styles.logout}>Sair</Text></TouchableOpacity>
      </View>

      {loading && (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#22c55e" />
          <Text style={styles.muted}>Carregando questões…</Text>
        </View>
      )}

      {error ? (
        <View style={styles.notice}>
          <Text style={styles.error}>{error}</Text>
          <TouchableOpacity style={styles.button} onPress={load}>
            <Text style={styles.buttonText}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {!loading && !error && (
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.sectionTitle}>Visão geral</Text>
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{questoes.length}</Text>
              <Text style={styles.statLabel}>Questões</Text>
            </View>
            <View style={[styles.statCard, styles.statBlue]}>
              <Text style={styles.statValue}>{Object.keys(topicos).length}</Text>
              <Text style={styles.statLabel}>Tópicos</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Tópicos</Text>
          {Object.entries(topicos).map(([name, count]) => (
            <View key={name} style={styles.topicCard}>
              <Text style={styles.topicName}>{name}</Text>
              <Text style={styles.topicCount}>{count} questões</Text>
            </View>
          ))}

          <TouchableOpacity
            style={[styles.button, { marginTop: 24 }]}
            onPress={() => navigation.navigate('Questoes', { questoes })}
          >
            <Text style={styles.buttonText}>Abrir questões</Text>
          </TouchableOpacity>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function QuestoesScreen({ route, navigation }) {
  const questoes = route.params?.questoes || [];
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState('');
  const [resultado, setResultado] = useState(null);
  const [searchType, setSearchType] = useState('id');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTopico, setSelectedTopico] = useState('');
  const [selectedDificuldade, setSelectedDificuldade] = useState('');

  const topicos = useMemo(
    () => [...new Set(questoes.map((q) => q.topico || q.nome_t).filter(Boolean))].sort(),
    [questoes],
  );
  const dificuldades = useMemo(
    () => [...new Set(questoes.map((q) => q.dificuldade || q.nome_d).filter(Boolean))].sort(),
    [questoes],
  );
  const filteredQuestoes = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return questoes.filter((q) => {
      const id = String(q.id_questao || q.idq || q.id || '');
      const ano = String(q.ano || '');
      const vestibular = String(q.vestibular || '').toLowerCase();
      const topico = String(q.topico || q.nome_t || '');
      const dificuldade = String(q.dificuldade || q.nome_d || '');
      const matchesSearch = !term || (
        searchType === 'id' ? id === term :
        searchType === 'ano' ? ano === term :
        vestibular.includes(term)
      );
      return matchesSearch &&
        (!selectedTopico || topico === selectedTopico) &&
        (!selectedDificuldade || dificuldade === selectedDificuldade);
    });
  }, [questoes, searchTerm, searchType, selectedTopico, selectedDificuldade]);

  useEffect(() => {
    setIndex(0);
    setSelected('');
    setResultado(null);
  }, [searchTerm, searchType, selectedTopico, selectedDificuldade]);

  if (!questoes.length) {
    return (
      <View style={styles.center}>
        <Text>Nenhuma questão disponível.</Text>
      </View>
    );
  }

  const q = filteredQuestoes[index] || questoes[0];
  const enunciado = q.enunciado || q.enunciado_q || '';

  // Extrai alternativas A-E do enunciado
  const alternativas = [];
  const regex = /(?:^|\n)\s*\(?([A-E])\)?[).]\s*([\s\S]*?)(?=(?:\n\s*\(?[A-E]\)?[).]\s*)|$)/gi;
  let match;
  while ((match = regex.exec(enunciado)) !== null) {
    alternativas.push({ letra: match[1].toUpperCase(), texto: match[2].trim() });
  }
  const enunciadoLimpo = enunciado.split(/(?:^|\n)\s*\(?A\)?[).]\s*/i)[0];

  async function verificar() {
    if (!selected) return;
    try {
      const id = q.id_questao || q.idq || q.id;
      const data = await api(`/busca/resposta/${id}`);
      const correta = String(data?.resposta_correta || '').toUpperCase().trim();
      const ok = correta === selected.toUpperCase() || correta.includes(selected.toUpperCase());
      setResultado({
        ok,
        correta,
        explicacao: data?.explicacao || data?.comentario_prof_r || '',
      });
    } catch (e) {
      setResultado({ ok: null, correta: '—', explicacao: e.message });
    }
  }

  function proxima() {
    setSelected('');
    setResultado(null);
    if (index < filteredQuestoes.length - 1) setIndex(index + 1);
    else navigation.navigate('Home');
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.topTitle}>
          Questão {index + 1}/{questoes.length}
        </Text>
        <Text style={styles.logout}>{q.topico || q.nome_t || ''}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.questionStats}>
          <View style={styles.questionStatCard}>
            <Text style={styles.questionStatLabel}>LISTA</Text>
            <Text style={styles.questionStatValue}>{filteredQuestoes.length}</Text>
          </View>
          <View style={styles.questionStatCard}>
            <Text style={styles.questionStatLabel}>ATUAL</Text>
            <Text style={styles.questionStatValue}>{filteredQuestoes.length ? index + 1 : 0}</Text>
          </View>
          <View style={styles.questionStatCard}>
            <Text style={styles.questionStatLabel}>MODO</Text>
            <Text style={styles.questionStatValue}>{alternativas.length ? 'ABC' : 'Texto'}</Text>
          </View>
        </View>
        <View style={styles.filterPanel}>
          <Text style={styles.filterTitle}>Encontrar questão</Text>
          <View style={styles.filterTypeRow}>
            {[
              ['id', 'ID'],
              ['ano', 'Ano'],
              ['vestibular', 'Vestibular'],
            ].map(([value, label]) => (
              <TouchableOpacity key={value} style={[styles.filterType, searchType === value && styles.filterTypeSelected]} onPress={() => setSearchType(value)}>
                <Text style={searchType === value ? styles.filterTypeTextSelected : styles.filterTypeText}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            style={styles.filterInput}
            placeholder={searchType === 'id' ? 'Digite o ID da questão' : searchType === 'ano' ? 'Digite o ano' : 'Digite o vestibular'}
            placeholderTextColor="#94a3b8"
            value={searchTerm}
            onChangeText={setSearchTerm}
            keyboardType={searchType === 'id' || searchType === 'ano' ? 'numeric' : 'default'}
          />
          <Text style={styles.filterLabel}>Tópicos</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
            <TouchableOpacity style={[styles.chip, !selectedTopico && styles.chipSelected]} onPress={() => setSelectedTopico('')}>
              <Text style={!selectedTopico ? styles.chipTextSelected : styles.chipText}>Todos</Text>
            </TouchableOpacity>
            {topicos.map((topico) => (
              <TouchableOpacity key={topico} style={[styles.chip, selectedTopico === topico && styles.chipSelected]} onPress={() => setSelectedTopico(topico)}>
                <Text style={selectedTopico === topico ? styles.chipTextSelected : styles.chipText}>{topico}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <Text style={styles.filterLabel}>Dificuldade</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
            <TouchableOpacity style={[styles.chip, !selectedDificuldade && styles.chipSelected]} onPress={() => setSelectedDificuldade('')}>
              <Text style={!selectedDificuldade ? styles.chipTextSelected : styles.chipText}>Todas</Text>
            </TouchableOpacity>
            {dificuldades.map((dificuldade) => (
              <TouchableOpacity key={dificuldade} style={[styles.chip, selectedDificuldade === dificuldade && styles.chipSelected]} onPress={() => setSelectedDificuldade(dificuldade)}>
                <Text style={selectedDificuldade === dificuldade ? styles.chipTextSelected : styles.chipText}>{dificuldade}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          {(searchTerm || selectedTopico || selectedDificuldade) ? (
            <TouchableOpacity style={styles.clearButton} onPress={() => { setSearchTerm(''); setSearchType('id'); setSelectedTopico(''); setSelectedDificuldade(''); }}>
              <Text style={styles.clearButtonText}>Limpar filtros</Text>
            </TouchableOpacity>
          ) : null}
        </View>
        {!filteredQuestoes.length ? <View style={styles.notice}><Text style={styles.error}>Nenhuma questão encontrada.</Text></View> : null}
        {filteredQuestoes.length > 0 && <>
        {getQuestionImage(q) ? (
          <Image
            source={{ uri: getQuestionImage(q) }}
            style={styles.questionImage}
            resizeMode="contain"
            accessibilityLabel="Imagem da questao"
          />
        ) : null}
        <Text style={styles.enunciado}>{enunciadoLimpo}</Text>
        {alternativas.map((alt) => (
          <TouchableOpacity
            key={alt.letra}
            style={[styles.option, selected === alt.letra && styles.optionSelected]}
            onPress={() => { setSelected(alt.letra); setResultado(null); }}
          >
            <Text style={styles.optionLetter}>{alt.letra}</Text>
            <Text style={styles.optionText}>{alt.texto}</Text>
          </TouchableOpacity>
        ))}

        {resultado && (
          <View style={[styles.resultBox, resultado.ok ? styles.resultOk : styles.resultFail]}>
            <Text style={styles.resultTitle}>
              {resultado.ok === null ? 'Não foi possível verificar' : resultado.ok ? 'Correto!' : 'Incorreto'}
            </Text>
            <Text style={styles.muted}>Gabarito: {resultado.correta}</Text>
            {resultado.explicacao ? <Text style={styles.explicacao}>{resultado.explicacao}</Text> : null}
          </View>
        )}

        <View style={styles.row}>
          <TouchableOpacity
            style={[styles.button, styles.buttonOutline, { flex: 1 }]}
            onPress={verificar}
            disabled={!selected}
          >
            <Text style={styles.buttonOutlineText}>Verificar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.button, { flex: 1 }]} onPress={proxima}>
            <Text style={styles.buttonText}>
              {index < questoes.length - 1 ? 'Próxima' : 'Concluir'}
            </Text>
          </TouchableOpacity>
        </View>
        </>}
      </ScrollView>
    </SafeAreaView>
  );
}

export default function App() {
  const [token, setToken] = useState(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem('jwtToken').then((t) => {
      setToken(t);
      setBooting(false);
    });
  }, []);

  if (booting) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#22c55e" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!token ? (
          <Stack.Screen name="Login">
            {(props) => <LoginScreen {...props} setToken={setToken} />}
          </Stack.Screen>
        ) : (
          <>
            <Stack.Screen name="Home">
              {(props) => <HomeScreen {...props} setToken={setToken} />}
            </Stack.Screen>
            <Stack.Screen name="Questoes" component={QuestoesScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { backgroundColor: '#0f172a', padding: 32, paddingTop: 48, alignItems: 'center' },
  brand: {
    width: 56, height: 56, borderRadius: 12, backgroundColor: '#22c55e',
    color: '#0f172a', fontWeight: '900', fontSize: 22, textAlign: 'center',
    lineHeight: 56, overflow: 'hidden', marginBottom: 12,
  },
  title: { color: '#fff', fontSize: 22, fontWeight: '700' },
  subtitle: { color: '#86efac', marginTop: 4 },
  form: { padding: 24 },
  label: { fontSize: 18, fontWeight: '700', marginBottom: 16, color: '#0f172a' },
  input: {
    backgroundColor: '#fff', borderRadius: 10, padding: 14, marginBottom: 12,
    borderWidth: 1, borderColor: '#e2e8f0', fontSize: 16,
  },
  button: {
    backgroundColor: '#22c55e', borderRadius: 10, padding: 16,
    alignItems: 'center', marginTop: 8,
  },
  buttonOutline: { backgroundColor: 'transparent', borderWidth: 2, borderColor: '#22c55e' },
  buttonText: { color: '#0f172a', fontWeight: '700', fontSize: 16 },
  buttonOutlineText: { color: '#15803d', fontWeight: '700', fontSize: 16 },
  error: { color: '#dc2626', marginBottom: 8 },
  topBar: {
    backgroundColor: '#0f172a', paddingHorizontal: 16, paddingVertical: 14,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  topTitle: { color: '#fff', fontWeight: '700', fontSize: 16 },
  logout: { color: '#86efac' },
  scroll: { padding: 16, paddingBottom: 40 },
  questionStats: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  questionStatCard: {
    flex: 1, backgroundColor: '#1e3a8a', borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: '#3b82f6',
  },
  questionStatLabel: { color: '#bfdbfe', fontSize: 11, fontWeight: '800', marginBottom: 6 },
  questionStatValue: { color: '#fff', fontSize: 22, fontWeight: '800' },
  filterPanel: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 18,
    borderWidth: 1, borderColor: '#e2e8f0',
  },
  filterTitle: { fontSize: 18, fontWeight: '700', color: '#0f172a', marginBottom: 12 },
  filterTypeRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  filterType: { flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: '#e2e8f0', alignItems: 'center' },
  filterTypeSelected: { backgroundColor: '#dbeafe', borderWidth: 1, borderColor: '#2563eb' },
  filterTypeText: { color: '#475569', fontWeight: '600' },
  filterTypeTextSelected: { color: '#1d4ed8', fontWeight: '700' },
  filterInput: {
    backgroundColor: '#f8fafc', borderRadius: 8, padding: 12, marginBottom: 12,
    borderWidth: 1, borderColor: '#cbd5e1', fontSize: 15,
  },
  filterLabel: { color: '#334155', fontWeight: '700', marginBottom: 6 },
  chipsRow: { gap: 8, paddingBottom: 12 },
  chip: { borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#e2e8f0' },
  chipSelected: { backgroundColor: '#dbeafe', borderColor: '#2563eb' },
  chipText: { color: '#475569', fontSize: 13 },
  chipTextSelected: { color: '#1d4ed8', fontWeight: '700', fontSize: 13 },
  clearButton: { alignSelf: 'flex-start', paddingVertical: 6 },
  clearButtonText: { color: '#dc2626', fontWeight: '700' },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12, color: '#0f172a' },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  statCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 16,
    alignItems: 'center', borderWidth: 1, borderColor: '#e2e8f0',
  },
  statBlue: { backgroundColor: '#e0f2fe' },
  statValue: { fontSize: 22, fontWeight: '800', color: '#0f172a' },
  statLabel: { fontSize: 12, color: '#64748b', marginTop: 4 },
  topicCard: {
    backgroundColor: '#fff', borderRadius: 10, padding: 14, marginBottom: 8,
    borderWidth: 1, borderColor: '#e2e8f0',
  },
  topicName: { fontWeight: '600', color: '#0f172a' },
  topicCount: { color: '#64748b', fontSize: 13, marginTop: 2 },
  enunciado: { fontSize: 15, color: '#334155', marginBottom: 16, lineHeight: 22 },
  questionImage: {
    width: '100%', height: 220, backgroundColor: '#fff', borderRadius: 10,
    marginBottom: 16, borderWidth: 1, borderColor: '#e2e8f0',
  },
  option: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    borderRadius: 10, padding: 14, marginBottom: 8, borderWidth: 1.5, borderColor: '#e2e8f0',
  },
  optionSelected: { borderColor: '#22c55e', backgroundColor: '#dcfce7' },
  optionLetter: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: '#e2e8f0',
    textAlign: 'center', lineHeight: 32, fontWeight: '700', marginRight: 12, overflow: 'hidden',
  },
  optionText: { flex: 1, color: '#334155' },
  resultBox: { borderRadius: 10, padding: 14, marginVertical: 12, borderLeftWidth: 4 },
  resultOk: { backgroundColor: '#dcfce7', borderLeftColor: '#22c55e' },
  resultFail: { backgroundColor: '#fee2e2', borderLeftColor: '#dc2626' },
  resultTitle: { fontWeight: '700', color: '#0f172a' },
  muted: { color: '#64748b', fontSize: 13, marginTop: 4 },
  explicacao: { marginTop: 6, fontSize: 13, color: '#475569', fontStyle: 'italic' },
  notice: { padding: 24, alignItems: 'center' },
  row: { flexDirection: 'row', gap: 12, marginTop: 16 },
});
