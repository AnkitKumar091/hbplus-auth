import { useEffect, useState } from 'react';
import { View, Text, Image, Pressable, FlatList, StyleSheet } from 'react-native';
import { useAuth } from '../src/context/AuthContext';
import { supabase } from '../src/lib/supabase';

type Row = { id: string; email: string; full_name: string | null; role: string };

export default function Dashboard() {
  const { profile, session, signOut } = useAuth();
  const [users, setUsers] = useState<Row[]>([]);
  const isAdmin = profile?.role === 'admin';

  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      supabase
        .from('profiles')
        .select('id,email,full_name,role')
        .then(({ data }) => setUsers((data as Row[]) ?? []));
    }
  }, [isAdmin]);

  const name = profile?.full_name ?? session?.user.email;

  return (
    <View style={s.page}>
      <View style={s.wrap}>
        <View style={s.header}>
          <View style={s.row}>
            {profile?.avatar_url && !imgFailed ? (
  <Image source={{ uri: profile.avatar_url }} style={s.avatar} onError={() => setImgFailed(true)} />
) : (
  <View style={[s.avatar, s.avatarFallback]}>
    <Text style={s.avatarTxt}>{(name ?? '?').charAt(0).toUpperCase()}</Text>
  </View>
)}
            <View>
              <Text style={s.hello}>Hello, {name} 👋</Text>
              <Text style={s.email}>{session?.user.email}</Text>
            </View>
          </View>
          <View style={[s.badge, isAdmin && { backgroundColor: '#EEF2FF' }]}>
            <Text style={[s.badgeTxt, isAdmin && { color: '#4F46E5' }]}>
              {(profile?.role ?? 'user').toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={s.card}>
          <Text style={s.cardTitle}>{isAdmin ? 'Admin Panel – All Users' : 'Your Dashboard'}</Text>
          {isAdmin ? (
            <FlatList
              data={users}
              keyExtractor={(u) => u.id}
              renderItem={({ item }) => (
                <View style={s.userRow}>
                  <Text style={s.userTxt}>{item.email}</Text>
                  <Text style={s.role}>{item.role}</Text>
                </View>
              )}
            />
          ) : (
            <Text style={s.body}>You are logged in with a verified organisation account.</Text>
          )}
        </View>

        <Pressable style={s.logout} onPress={signOut}>
          <Text style={s.logoutTxt}>Logout</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F3F4F8', alignItems: 'center', padding: 20 },
  wrap: { width: '100%', maxWidth: 720, gap: 16, marginTop: 24 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  avatarFallback: { backgroundColor: '#4F46E5', alignItems: 'center', justifyContent: 'center' },
avatarTxt: { color: '#fff', fontWeight: '700', fontSize: 18 },
  hello: { fontSize: 20, fontWeight: '700', color: '#111827' },
  email: { fontSize: 13, color: '#6B7280' },
  badge: { backgroundColor: '#F3F4F6', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  badgeTxt: { fontSize: 12, fontWeight: '700', color: '#374151' },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 20 },
  cardTitle: { fontSize: 16, fontWeight: '600', marginBottom: 12, color: '#111827' },
  body: { color: '#4B5563' },
  userRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  userTxt: { color: '#111827' },
  role: { color: '#6B7280' },
  logout: { backgroundColor: '#111827', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  logoutTxt: { color: '#fff', fontWeight: '600' },
});