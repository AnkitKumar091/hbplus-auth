import { View, Text, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { useAuth } from '../src/context/AuthContext';
import { ALLOWED_DOMAIN } from '../src/lib/domain';

export default function Login() {
  const { signInWithGoogle, signingIn, error } = useAuth();

  return (
    <View style={s.page}>
      <View style={s.card}>
        <View style={s.logo}>
          <Text style={s.logoTxt}>H+</Text>
        </View>
        <Text style={s.title}>Welcome back</Text>
        <Text style={s.sub}>Sign in with your @{ALLOWED_DOMAIN} account to continue</Text>

        {error && (
          <View style={s.err}>
            <Text style={s.errTxt}>{error}</Text>
          </View>
        )}

        <Pressable
          style={({ pressed }) => [s.btn, pressed && { opacity: 0.85 }, signingIn && { opacity: 0.6 }]}
          onPress={signInWithGoogle}
          disabled={signingIn}
        >
          {signingIn ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={s.btnTxt}>Login with Google</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F3F4F8', alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: {
    width: '100%', maxWidth: 420, backgroundColor: '#fff', borderRadius: 20, padding: 32, alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 24, shadowOffset: { width: 0, height: 8 }, elevation: 4,
  },
  logo: { width: 56, height: 56, borderRadius: 16, backgroundColor: '#4F46E5', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  logoTxt: { color: '#fff', fontSize: 20, fontWeight: '800' },
  title: { fontSize: 24, fontWeight: '700', color: '#111827' },
  sub: { fontSize: 14, color: '#6B7280', textAlign: 'center', marginTop: 8, marginBottom: 24 },
  err: { backgroundColor: '#FEF2F2', borderColor: '#FECACA', borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 16, width: '100%' },
  errTxt: { color: '#B91C1C', fontSize: 13, textAlign: 'center' },
  btn: { backgroundColor: '#4F46E5', borderRadius: 12, paddingVertical: 14, width: '100%', alignItems: 'center' },
  btnTxt: { color: '#fff', fontSize: 16, fontWeight: '600' },
});