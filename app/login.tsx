import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useContext, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import logo from "../assets/briconnect3.png";
import { AuthContext } from "../context/AuthContext";

export default function Login() {
  const router = useRouter();
  const { role } = useLocalSearchParams();
  const context = useContext(AuthContext);

  if (!context) throw new Error("AuthContext non fourni");

  const { login } = context;

  const userRole = Array.isArray(role) ? role[0] : role;
  const isPro = userRole === "pro";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      Alert.alert(
        "Champs manquants",
        "Veuillez renseigner votre adresse e-mail et votre mot de passe."
      );
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(cleanEmail)) {
      Alert.alert(
        "Adresse invalide",
        "Veuillez saisir une adresse e-mail valide."
      );
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(
        "https://brico-8fih.onrender.com/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: cleanEmail,
            password,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.message || data.error || "Impossible de se connecter."
        );
      }

      await login({
        token: data.token,
        role: data.role,
        userId: data.userId,
        onboardingCompleted: data.onboardingCompleted ?? false,
      });

      if (data.role === "pro") {
        if (!data.onboardingCompleted) {
          router.replace("/onboardingPro");
        } else {
          router.replace("/homePro");
        }
      } else {
        router.replace("/homeClient");
      }
    } catch (err: any) {
      console.error("LOGIN ERROR:", err);

      Alert.alert(
        "Connexion impossible",
        err?.message || "Impossible de contacter le serveur."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topDecoration}>
          <Image
            source={logo}
            style={styles.logo}
            resizeMode="contain"
            accessible
            accessibilityLabel="Logo Briconnect"
          />

          <Text style={styles.brandSubtitle}>
            Donnons vie à vos projets
          </Text>
        </View>

        <View style={styles.card}>
          

          <View style={styles.roleContainer}>
            <Text style={styles.roleIcon}>
              {isPro ? "🛠️" : "🏡"}
            </Text>

            <View style={{ flex: 1 }}>
              <Text style={styles.roleLabel}>
                Connexion à votre espace
              </Text>

              <Text style={styles.roleValue}>
                {isPro ? "Professionnel" : "Particulier"}
              </Text>
            </View>
          </View>

          <Text style={styles.inputLabel}>Adresse e-mail</Text>

          <View style={styles.inputContainer}>
            <Text style={styles.inputIcon}>✉️</Text>

            <TextInput
              placeholder="exemple@email.com"
              placeholderTextColor="#A0AAA7"
              value={email}
              onChangeText={setEmail}
              style={styles.input}
              editable={!loading}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              returnKeyType="next"
            />
          </View>

          <Text style={styles.inputLabel}>Mot de passe</Text>

          <View style={styles.inputContainer}>
            <Text style={styles.inputIcon}>🔒</Text>

            <TextInput
              placeholder="Votre mot de passe"
              placeholderTextColor="#A0AAA7"
              value={password}
              onChangeText={setPassword}
              style={styles.input}
              editable={!loading}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete="current-password"
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />

            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
              disabled={loading}
              style={styles.visibilityButton}
            >
              <Text style={styles.visibilityText}>
                {showPassword ? "Masquer" : "Voir"}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
            style={styles.submitButton}
          >
            <LinearGradient
              colors={["#30A590", "#1A5B4F"]}
              style={styles.submitGradient}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>
                  Se connecter →
                </Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
  onPress={() => router.push("/forgotPassword")}
  style={{ alignSelf: "flex-end", marginTop: 14, marginBottom: 10 }}
>
  <Text style={{ color: "#0D9488", fontFamily: "Montt" }}>
    Mot de passe oublié ?
  </Text>
</TouchableOpacity>

          <View style={styles.separator}>
            <View style={styles.separatorLine} />
            <Text style={styles.separatorText}>OU</Text>
            <View style={styles.separatorLine} />
          </View>

          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: "/register",
                params: { role: userRole },
              })
            }
            disabled={loading}
            style={styles.registerButton}
          >
            <Text style={styles.registerText}>
              Pas encore de compte ?{" "}
              <Text style={styles.registerLink}>
                Créer un compte
              </Text>
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>
          Votre espace Briconnect vous attend.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F2F7F5",
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 22,
    paddingVertical: 35,
  },

  topDecoration: {
    alignItems: "center",
    marginBottom: 25,
  },

  logo: {
    width: 100,
    height: 100,
    borderRadius: 18
  },

  brandSubtitle: {
    fontFamily: "Montmed",
    color: "#7A9189",
    fontSize: 13,
    marginTop: 3,
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    padding: 23,
    shadowColor: "#183F35",
    shadowOpacity: 0.09,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 7 },
    elevation: 5,
  },


  roleContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EDF7F3",
    padding: 14,
    borderRadius: 17,
    marginBottom: 23,
    gap: 12,
  },

  roleIcon: {
    fontSize: 27,
  },

  roleLabel: {
    fontFamily: "Mont",
    color: "#81938C",
    fontSize: 11,
  },

  roleValue: {
    fontFamily: "Montt",
    color: "#1A5B4F",
    fontSize: 15,
    marginTop: 3,
  },

  inputLabel: {
    fontFamily: "Montt",
    fontSize: 13,
    color: "#315F53",
    marginBottom: 8,
    marginTop: 12,
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F7F9F8",
    borderWidth: 1,
    borderColor: "#E5ECE9",
    borderRadius: 15,
    height: 55,
    paddingHorizontal: 13,
  },

  inputIcon: {
    fontSize: 17,
    marginRight: 10,
  },

  input: {
    flex: 1,
    height: "100%",
    fontFamily: "Mont",
    fontSize: 13,
    color: "#243C34",
    paddingVertical: 0,
  },

  visibilityButton: {
    paddingVertical: 10,
    paddingLeft: 8,
  },

  visibilityText: {
    fontFamily: "Montt",
    fontSize: 11,
    color: "#23836F",
  },

  submitButton: {
    marginTop: 27,
    borderRadius: 16,
    overflow: "hidden",
  },

  submitGradient: {
    height: 57,
    alignItems: "center",
    justifyContent: "center",
  },

  submitText: {
    fontFamily: "Montt",
    fontSize: 15,
    color: "#FFFFFF",
  },

  separator: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 23,
    gap: 12,
  },

  separatorLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#E9EFEC",
  },

  separatorText: {
    fontFamily: "Mont",
    fontSize: 11,
    color: "#A3B0AA",
  },

  registerButton: {
    alignItems: "center",
    paddingVertical: 5,
  },

  registerText: {
    fontFamily: "Mont",
    fontSize: 13,
    color: "#778780",
  },

  registerLink: {
    fontFamily: "Montt",
    color: "#23836F",
  },

  footer: {
    fontFamily: "Mont",
    color: "#96A69F",
    textAlign: "center",
    fontSize: 11,
    lineHeight: 18,
    marginTop: 22,
  },
});