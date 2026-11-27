import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useContext, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { AuthContext } from "../context/AuthContext";

export default function Register() {
  const router = useRouter();
  const { role } = useLocalSearchParams();
  const context = useContext(AuthContext);

  if (!context) throw new Error("AuthContext non fourni");

  const { login } = context;


const userRole = Array.isArray(role) ? role[0] : role;

const isPro = userRole === "pro";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || !cleanEmail || !password || !confirmPassword) {
      Alert.alert("Champs manquants", "Veuillez remplir tous les champs.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(cleanEmail)) {
      Alert.alert("Adresse invalide", "Veuillez saisir une adresse e-mail valide.");
      return;
    }

    if (password.length < 8) {
      Alert.alert(
        "Mot de passe trop court",
        "Votre mot de passe doit contenir au moins 8 caractères."
      );
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert(
        "Mots de passe différents",
        "Les deux mots de passe ne correspondent pas."
      );
      return;
    }

    if (!userRole || !["client", "pro"].includes(userRole)) {
  Alert.alert(
    "Erreur",
    "Le type de compte est manquant. Veuillez recommencer l'inscription."
  );
  return;
}

    setLoading(true);

    try {
      const res = await fetch(
        "https://brico-8fih.onrender.com/api/auth/register",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            password,
            role: userRole,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.message || data.error || "Impossible de créer le compte."
        );
      }

      await login({
        token: data.token,
        role: data.role,
        userId: data.userId,
        onboardingCompleted: data.onboardingCompleted ?? false
      });

      if (data.role === "pro") {
        router.replace("/onboardingPro");
      } else {
        router.replace("/homeClient");
      }
    } catch (err: any) {
      console.error("REGISTER ERROR:", err);

      Alert.alert(
        "Inscription impossible",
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
        

        <View style={styles.card}>
          <View style={styles.heading}>
            <Text style={styles.title}>Bienvenue !</Text>

            <Text style={styles.subtitle}>
              Créez votre compte pour rejoindre la communauté Briconnect.
            </Text>
          </View>

          <View style={styles.roleContainer}>
            <Text style={styles.roleIcon}>
              {isPro ? "🛠️" : "🏡"}
            </Text>

            <View style={{ flex: 1 }}>
              <Text style={styles.roleLabel}>
                Vous créez un compte
              </Text>
              <Text style={styles.roleValue}>
                {isPro ? "Professionnel" : "Particulier"}
              </Text>
            </View>
          </View>

          <Text style={styles.inputLabel}>Nom complet</Text>
          <View style={styles.inputContainer}>
            <Text style={styles.inputIcon}>👤</Text>
            <TextInput
              placeholder="Ex : Jean Dupont"
              placeholderTextColor="#A0AAA7"
              value={name}
              onChangeText={setName}
              style={styles.input}
              editable={!loading}
              autoCapitalize="words"
              autoComplete="name"
              returnKeyType="next"
            />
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
              placeholder="8 caractères minimum"
              placeholderTextColor="#A0AAA7"
              value={password}
              onChangeText={setPassword}
              style={styles.input}
              editable={!loading}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete="new-password"
              returnKeyType="next"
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

          <Text style={styles.inputLabel}>Confirmer le mot de passe</Text>
          <View style={styles.inputContainer}>
            <Text style={styles.inputIcon}>🔐</Text>
            <TextInput
              placeholder="Répétez votre mot de passe"
              placeholderTextColor="#A0AAA7"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              style={styles.input}
              editable={!loading}
              secureTextEntry={!showConfirmPassword}
              autoCapitalize="none"
              autoComplete="new-password"
              returnKeyType="done"
              onSubmitEditing={handleRegister}
            />

            <TouchableOpacity
              onPress={() =>
                setShowConfirmPassword(!showConfirmPassword)
              }
              disabled={loading}
              style={styles.visibilityButton}
            >
              <Text style={styles.visibilityText}>
                {showConfirmPassword ? "Masquer" : "Voir"}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={handleRegister}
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
                  Créer mon compte →
                </Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.separator}>
            <View style={styles.separatorLine} />
            <Text style={styles.separatorText}>OU</Text>
            <View style={styles.separatorLine} />
          </View>

          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: "/login",
                params: { role: userRole },
              })
            }
            disabled={loading}
            style={styles.loginButton}
          >
            <Text style={styles.loginText}>
              Déjà membre ?{" "}
              <Text style={styles.loginLink}>Se connecter</Text>
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>
          En créant votre compte, vous rejoignez la communauté Briconnect.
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
    paddingVertical: 44,
  },

  

 

  

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    padding: 20,
    shadowColor: "#183F35",
    shadowOpacity: 0.09,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 7 },
    elevation: 5,
  },

  heading: {
    marginBottom: 18,
  },

  title: {
    fontFamily: "Montt",
    fontSize: 25,
    color: "#1A5B4F",
  },

  subtitle: {
    fontFamily: "Mont",
    fontSize: 13,
    color: "#82918C",
    lineHeight: 21,
    marginTop: 6,
  },

  roleContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EDF7F3",
    padding: 14,
    borderRadius: 17,
    marginBottom: 18,
    gap: 12,
  },

  roleIcon: {
    fontSize: 26,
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
    height: 54,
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
    marginTop: 24,
    borderRadius: 16,
    overflow: "hidden",
  },

  submitGradient: {
    height: 54,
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
    marginVertical: 20,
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

  loginButton: {
    alignItems: "center",
    paddingVertical: 5,
  },

  loginText: {
    fontFamily: "Mont",
    fontSize: 13,
    color: "#778780",
  },

  loginLink: {
    fontFamily: "Montt",
    color: "#23836F",
  },

  footer: {
    fontFamily: "Mont",
    color: "#96A69F",
    textAlign: "center",
    fontSize: 11,
    lineHeight: 16,
    marginTop: 16,
    paddingHorizontal: 15,
  },
});