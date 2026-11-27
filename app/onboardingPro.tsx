import { File } from "expo-file-system";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useContext, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import logo from "../assets/briconnectICON.png";
import { AuthContext } from "../context/AuthContext";
import { useApi } from "../services/api";

type City = {
  nom: string;
  code: string;
  departement: {
    code: string;
  };
  centre?: {
    type?: string;
    coordinates: [number, number];
  };
};

const categories = [
  "Plomberie",
  "Électricité",
  "Peinture",
  "Agencement",
  "Carrelage",
  "Divers",
  "Jardinage",
  "Déménagement",
];

const equipmentOptions = [
  "Caisse à outils",
  "Perceuse",
  "Vis / Chevilles",
  "Ponceuse",
  "Multimètre",
  "Escabeau",
  "Pinceaux",
  "Rouleaux",
  "Camion",
  "Laser",
  "Bâche de protection",
  "Scie sauteuse",
  "Scie circulaire",
  "Coupe-carrelage",
];

const IDF_DEPARTMENTS = [
  "75", "92", "93", "94", "77", "78", "91", "95",
];

const PARIS_ARRONDISSEMENTS = [
  "Paris 1er", "Paris 2e", "Paris 3e", "Paris 4e",
  "Paris 5e", "Paris 6e", "Paris 7e", "Paris 8e",
  "Paris 9e", "Paris 10e", "Paris 11e", "Paris 12e",
  "Paris 13e", "Paris 14e", "Paris 15e", "Paris 16e",
  "Paris 17e", "Paris 18e", "Paris 19e", "Paris 20e",
];

const PARIS_ARRONDISSEMENT_COORDINATES: Record<
  string,
  { latitude: number; longitude: number }
> = {
  "Paris 1er": { latitude: 48.8626, longitude: 2.3363 },
  "Paris 2e": { latitude: 48.8685, longitude: 2.3427 },
  "Paris 3e": { latitude: 48.8637, longitude: 2.3615 },
  "Paris 4e": { latitude: 48.8543, longitude: 2.3574 },
  "Paris 5e": { latitude: 48.8448, longitude: 2.3471 },
  "Paris 6e": { latitude: 48.8499, longitude: 2.3329 },
  "Paris 7e": { latitude: 48.8561, longitude: 2.3126 },
  "Paris 8e": { latitude: 48.8770, longitude: 2.3174 },
  "Paris 9e": { latitude: 48.8760, longitude: 2.3375 },
  "Paris 10e": { latitude: 48.8761, longitude: 2.3601 },
  "Paris 11e": { latitude: 48.8594, longitude: 2.3787 },
  "Paris 12e": { latitude: 48.8402, longitude: 2.3876 },
  "Paris 13e": { latitude: 48.8322, longitude: 2.3556 },
  "Paris 14e": { latitude: 48.8331, longitude: 2.3264 },
  "Paris 15e": { latitude: 48.8421, longitude: 2.2987 },
  "Paris 16e": { latitude: 48.8638, longitude: 2.2769 },
  "Paris 17e": { latitude: 48.8845, longitude: 2.3224 },
  "Paris 18e": { latitude: 48.8925, longitude: 2.3444 },
  "Paris 19e": { latitude: 48.8875, longitude: 2.3848 },
  "Paris 20e": { latitude: 48.8632, longitude: 2.3986 },
};

const TOTAL_STEPS = 7;
const MAX_PORTFOLIO_IMAGES = 10;

export default function OnboardingPro() {
  const router = useRouter();
  const { apiFetch } = useApi();

  const context = useContext(AuthContext);
  if (!context) throw new Error("AuthContext non fourni");

  const { user, updateUser } = context;

  // -1 correspond à l'écran de bienvenue.
  const [step, setStep] = useState(-1);

  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [locationCoordinates, setLocationCoordinates] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  const [skills, setSkills] = useState<string[]>([]);
  const [equipment, setEquipment] = useState<string[]>([]);
  const [description, setDescription] = useState("");

  const [profileImage, setProfileImage] = useState<any>(null);
  const [portfolio, setPortfolio] = useState<any[]>([]);

  const [locationQuery, setLocationQuery] = useState("");
  const [cities, setCities] = useState<City[]>([]);
  const [showCityModal, setShowCityModal] = useState(false);

  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [loadingStep, setLoadingStep] = useState(false);

  const progress = step < 0 ? 0 : ((step + 1) / TOTAL_STEPS) * 100;

  const stepTitles = [
    "Ton numéro",
    "Ta zone d'activité",
    "Tes compétences",
    "Ton matériel",
    "Présente-toi",
    "Ta photo de profil",
    "Tes réalisations",
  ];

  const toggleSelection = (
    value: string,
    values: string[],
    setter: (values: string[]) => void
  ) => {
    setter(
      values.includes(value)
        ? values.filter((item) => item !== value)
        : [...values, value]
    );
  };

  const saveStep = async (data: any) => {
    await apiFetch("/users/profile/pro", {
      method: "PUT",
      body: data,
    });
  };

  const goBack = () => {
    if (loadingStep || loadingSubmit) return;

    if (step === 0) {
      setStep(-1);
    } else if (step > 0) {
      setStep(step - 1);
    }
  };

  const nextStep = () => {
    setStep((current) => Math.min(current + 1, TOTAL_STEPS - 1));
  };

  const skipStep = () => {
    if (step < 3 || loadingStep || loadingSubmit) return;

    if (step === TOTAL_STEPS - 1) {
      completeOnboarding();
    } else {
      nextStep();
    }
  };

  const handleContinue = async () => {
    if (loadingStep || loadingSubmit) return;

    // Téléphone obligatoire
    if (step === 0) {
      const cleanedPhone = phone.replace(/\s/g, "");

      if (!/^(?:(?:\+33|0033|0)[1-9]\d{8})$/.test(cleanedPhone)) {
        Alert.alert(
          "Numéro invalide",
          "Entre un numéro de téléphone français valide."
        );
        return;
      }

      setLoadingStep(true);

      try {
        await saveStep({ phone });
        nextStep();
      } catch (error) {
        Alert.alert("Erreur", "Impossible d'enregistrer ton numéro.");
      } finally {
        setLoadingStep(false);
      }

      return;
    }

    // Ville obligatoire
    if (step === 1) {
      if (!location) {
        Alert.alert("Ville manquante", "Sélectionne ta ville pour continuer.");
        return;
      }

      setLoadingStep(true);

      try {
        await saveStep({
          location,
          locationCoordinates,
        });
        nextStep();
      } catch (error) {
        Alert.alert("Erreur", "Impossible d'enregistrer ta ville.");
      } finally {
        setLoadingStep(false);
      }

      return;
    }

    // Compétences obligatoires
    if (step === 2) {
      if (skills.length === 0) {
        Alert.alert(
          "Choisis tes compétences",
          "Sélectionne au moins un domaine d'activité."
        );
        return;
      }

      setLoadingStep(true);

      try {
        await saveStep({ skills });
        nextStep();
      } catch (error) {
        Alert.alert("Erreur", "Impossible d'enregistrer tes compétences.");
      } finally {
        setLoadingStep(false);
      }

      return;
    }

    // Matériel
    if (step === 3) {
      setLoadingStep(true);

      try {
        if (equipment.length > 0) {
          await saveStep({ equipment });
        }
        nextStep();
      } catch (error) {
        Alert.alert("Erreur", "Impossible d'enregistrer ton matériel.");
      } finally {
        setLoadingStep(false);
      }

      return;
    }

    // Description
    if (step === 4) {
      setLoadingStep(true);

      try {
        if (description.trim()) {
          await saveStep({ description: description.trim() });
        }
        nextStep();
      } catch (error) {
        Alert.alert("Erreur", "Impossible d'enregistrer ta description.");
      } finally {
        setLoadingStep(false);
      }

      return;
    }

    // Photo de profil
    if (step === 5) {
      nextStep();
      return;
    }

    // Dernière étape
    if (step === 6) {
      completeOnboarding();
    }
  };

  const searchCities = async (text: string) => {
    setLocationQuery(text);

    if (text.trim().length < 2) {
      setCities([]);
      setShowCityModal(false);
      return;
    }

    if (text.toLowerCase().includes("paris")) {
      setCities(
        PARIS_ARRONDISSEMENTS.map((nom, index) => ({
          code: `paris-${index + 1}`,
          nom,
          departement: { code: "75" },
        }))
      );
      setShowCityModal(true);
      return;
    }

    try {
      const res = await fetch(
        `https://geo.api.gouv.fr/communes?nom=${encodeURIComponent(
          text
        )}&fields=departement,code,centre&limit=20`
      );

      if (!res.ok) throw new Error("Erreur de recherche");

      const data: City[] = await res.json();

      const sorted = data.sort((a, b) => {
        const aIsIDF = IDF_DEPARTMENTS.includes(a.departement.code);
        const bIsIDF = IDF_DEPARTMENTS.includes(b.departement.code);

        if (aIsIDF && !bIsIDF) return -1;
        if (!aIsIDF && bIsIDF) return 1;

        if (a.departement.code === "92") return -1;
        if (b.departement.code === "92") return 1;

        return 0;
      });

      setCities(sorted);
      setShowCityModal(sorted.length > 0);
    } catch (error) {
      console.log("Erreur villes:", error);
    }
  };

  const selectCity = (item: City) => {
    const selected = `${item.nom} (${item.departement.code})`;

    setLocation(selected);
    setLocationQuery(selected);

    const parisCoordinates =
      PARIS_ARRONDISSEMENT_COORDINATES[item.nom];

    if (parisCoordinates) {
      setLocationCoordinates(parisCoordinates);
    } else if (item.centre?.coordinates) {
      const [longitude, latitude] = item.centre.coordinates;

      setLocationCoordinates({
        latitude,
        longitude,
      });
    } else {
      setLocationCoordinates(null);
    }

    setCities([]);
    setShowCityModal(false);
  };

  const pickProfileImage = async () => {
    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        "Autorisation nécessaire",
        "Autorise l'accès à tes photos pour ajouter une photo de profil."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setProfileImage(result.assets[0]);
    }
  };

  const pickPortfolioImages = async () => {
    const remaining = MAX_PORTFOLIO_IMAGES - portfolio.length;

    if (remaining <= 0) {
      Alert.alert(
        "Limite atteinte",
        "Tu peux ajouter jusqu'à 10 réalisations."
      );
      return;
    }

    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        "Autorisation nécessaire",
        "Autorise l'accès à tes photos pour ajouter tes réalisations."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.8,
    });

    if (!result.canceled) {
      setPortfolio((previous) => [
        ...previous,
        ...result.assets.slice(0, remaining),
      ]);
    }
  };

  const removePortfolioImage = (index: number) => {
    setPortfolio((previous) =>
      previous.filter((_, imageIndex) => imageIndex !== index)
    );
  };

  const completeOnboarding = async () => {
    if (loadingSubmit) return;

    try {
      if (!user) throw new Error("User absent");

      setLoadingSubmit(true);

      const formData = new FormData();

      formData.append("phone", phone);
      formData.append("location", location);

      if (locationCoordinates) {
        formData.append(
          "locationCoordinates",
          JSON.stringify(locationCoordinates)
        );
      }

      formData.append("description", description.trim());
      formData.append("skills", JSON.stringify(skills));
      formData.append("equipment", JSON.stringify(equipment));

      if (profileImage?.uri) {
        const manipulated = await ImageManipulator.manipulateAsync(
          profileImage.uri,
          [],
          {
            compress: 0.7,
            format: ImageManipulator.SaveFormat.JPEG,
          }
        );

        const file = new File(manipulated.uri);
        formData.append("profileImage", file as any);
      }

      for (const image of portfolio.slice(0, MAX_PORTFOLIO_IMAGES)) {
        if (!image.uri) continue;

        const manipulated = await ImageManipulator.manipulateAsync(
          image.uri,
          [],
          {
            compress: 0.7,
            format: ImageManipulator.SaveFormat.JPEG,
          }
        );

        const file = new File(manipulated.uri);
        formData.append("portfolio", file as any);
      }

      await apiFetch("/users/profile/pro", {
        method: "PUT",
        body: formData,
      });

      await apiFetch("/users/onboarding-complete", {
        method: "PUT",
      });

      await updateUser({ onboardingCompleted: true });

      router.replace("/homePro");
    } catch (error) {
      console.error("Erreur onboarding:", error);

      Alert.alert(
        "Une erreur est survenue",
        "Impossible de terminer ton inscription. Vérifie ta connexion et réessaie."
      );
    } finally {
      setLoadingSubmit(false);
    }
  };

  const renderTag = (
    label: string,
    selected: boolean,
    onPress: () => void
  ) => (
    <TouchableOpacity
      key={label}
      activeOpacity={0.75}
      onPress={onPress}
      style={[styles.tag, selected && styles.tagActive]}
    >
      <Text style={[styles.tagText, selected && styles.tagTextActive]}>
        {label}
      </Text>

      <View style={[styles.tagCheck, selected && styles.tagCheckActive]}>
        {selected && <Text style={styles.tagCheckText}>✓</Text>}
      </View>
    </TouchableOpacity>
  );

  const renderFooterButton = (
    label = "Continuer",
    onPress = handleContinue
  ) => (
    <TouchableOpacity
      activeOpacity={0.85}
      style={[
        styles.primaryButton,
        (loadingStep || loadingSubmit) && styles.disabledButton,
      ]}
      onPress={onPress}
      disabled={loadingStep || loadingSubmit}
    >
      {loadingStep || loadingSubmit ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <>
          <Text style={styles.primaryButtonText}>{label}</Text>
          <Text style={styles.primaryButtonArrow}>→</Text>
        </>
      )}
    </TouchableOpacity>
  );

  // ÉCRAN DE BIENVENUE
  if (step === -1) {
    return (
      <View style={styles.welcomeContainer}>
        <View style={styles.welcomeTop}>
          <Text style={styles.logo}>briconnect.</Text>
          <View style={styles.proBadge}>
            <Text style={styles.proBadgeText}>ESPACE PRO</Text>
          </View>
        </View>

        <View style={styles.welcomeContent}>
          <View style={styles.illustration}>
            <Image source={logo} style={{width: 120, height: 120}} />
          </View>

          <Text style={styles.welcomeEyebrow}>
            BIENVENUE CHEZ BRICONNECT
          </Text>

          <Text style={styles.welcomeTitle}>
            Ton activité mérite d'être visible.
          </Text>

          <Text style={styles.welcomeSubtitle}>
            Créons ensemble ton profil professionnel pour mettre en avant
            ton savoir-faire et tes réalisations.
          </Text>

          <View style={styles.benefits}>
            {[
              ["user-round-check", "Un profil à ton image"],
              ["briefcase-business", "Tes compétences mises en avant"],
              ["images", "Tes réalisations visibles"],
            ].map(([icon, label]) => (
              <View key={label} style={styles.benefitRow}>
                <View style={styles.benefitCheck}>
                  <Text style={styles.benefitCheckText}>✓</Text>
                </View>
                <Text style={styles.benefitText}>{label}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.welcomeBottom}>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={nextStep}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryButtonText}>Créer mon profil</Text>
            <Text style={styles.primaryButtonArrow}>→</Text>
          </TouchableOpacity>

          <Text style={styles.welcomeFootnote}>
            Quelques minutes suffisent · Gratuit
          </Text>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={goBack}
          disabled={loadingStep || loadingSubmit}
          style={styles.backButton}
        >
          <Text style={styles.backButtonText}>‹</Text>
        </TouchableOpacity>

        <View style={styles.progressInfo}>
          <Text style={styles.progressLabel}>
            ÉTAPE {step + 1} SUR {TOTAL_STEPS}
          </Text>
          <Text style={styles.progressPercent}>
            {Math.round(progress)}%
          </Text>
        </View>
      </View>

      <View style={styles.progressTrack}>
        <View
          style={[styles.progressFill, { width: `${progress}%` }]}
        />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* TÉLÉPHONE */}
        {step === 0 && (
          <View style={styles.stepContent}>
            <View style={styles.stepIcon}>
              <Text style={styles.stepEmoji}>📱</Text>
            </View>

            <Text style={styles.stepEyebrow}>POUR COMMENCER</Text>
            <Text style={styles.stepTitle}>Ton numéro de téléphone</Text>
            <Text style={styles.stepDescription}>
              Pour faciliter les échanges avec tes futurs clients.
            </Text>

            <Text style={styles.fieldLabel}>Numéro de téléphone</Text>
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="06 12 34 56 78"
              placeholderTextColor="#A2ADA7"
              keyboardType="phone-pad"
              autoComplete="tel"
              maxLength={20}
            />

            <View style={styles.infoBox}>
              <Text style={styles.infoIcon}>🔒</Text>
              <Text style={styles.infoText}>
                Ton numéro reste privé et n'est communiqué qu'avec ton accord.
              </Text>
            </View>
          </View>
        )}

        {/* VILLE */}
        {step === 1 && (
          <View style={styles.stepContent}>
            <View style={styles.stepIcon}>
              <Text style={styles.stepEmoji}>📍</Text>
            </View>

            <Text style={styles.stepEyebrow}>TA LOCALISATION</Text>
            <Text style={styles.stepTitle}>Où exerces-tu ?</Text>
            <Text style={styles.stepDescription}>
              Indique ta ville pour mettre en avant ton activité auprès
              des personnes proches de toi.
            </Text>

            <Text style={styles.fieldLabel}>Ta ville</Text>

            <TextInput
              value={locationQuery}
              onChangeText={searchCities}
              placeholder="Rechercher une ville..."
              placeholderTextColor="#A2ADA7"
              style={styles.input}
              autoCorrect={false}
              autoCapitalize="words"
            />

            {location ? (
              <View style={styles.selectedCity}>
                <Text style={styles.selectedCityIcon}>✓</Text>
                <Text style={styles.selectedCityText}>{location}</Text>
                <TouchableOpacity
                  onPress={() => {
                    setLocation("");
                    setLocationQuery("");
                    setLocationCoordinates(null);
                  }}
                >
                  <Text style={styles.changeCity}>Modifier</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <Text style={styles.helperText}>
                Sélectionne une ville dans les suggestions.
              </Text>
            )}
          </View>
        )}

        {/* COMPÉTENCES */}
        {step === 2 && (
          <View style={styles.stepContent}>
            <View style={styles.stepIcon}>
              <Text style={styles.stepEmoji}>🔨</Text>
            </View>

            <Text style={styles.stepEyebrow}>TON SAVOIR-FAIRE</Text>
            <Text style={styles.stepTitle}>Quel est ton métier ?</Text>
            <Text style={styles.stepDescription}>
              Sélectionne les prestations que tu maîtrises. Tu peux en
              choisir plusieurs.
            </Text>

            <View style={styles.tagsContainer}>
              {categories.map((category) =>
                renderTag(
                  category,
                  skills.includes(category),
                  () =>
                    toggleSelection(category, skills, setSkills)
                )
              )}
            </View>

            <Text style={styles.selectionCount}>
              {skills.length} compétence(s) sélectionnée(s)
            </Text>
          </View>
        )}

        {/* MATÉRIEL */}
        {step === 3 && (
          <View style={styles.stepContent}>
            <View style={styles.stepIcon}>
              <Text style={styles.stepEmoji}>🧰</Text>
            </View>

            <Text style={styles.stepEyebrow}>TON ÉQUIPEMENT</Text>
            <Text style={styles.stepTitle}>Quel matériel possèdes-tu ?</Text>
            <Text style={styles.stepDescription}>
              Cela permet de mieux connaître tes possibilités
              d'intervention.
            </Text>

            <View style={styles.tagsContainer}>
              {equipmentOptions.map((item) =>
                renderTag(
                  item,
                  equipment.includes(item),
                  () =>
                    toggleSelection(item, equipment, setEquipment)
                )
              )}
            </View>

            <Text style={styles.optionalText}>
              Cette étape est facultative.
            </Text>
          </View>
        )}

        {/* DESCRIPTION */}
        {step === 4 && (
          <View style={styles.stepContent}>
            <View style={styles.stepIcon}>
              <Text style={styles.stepEmoji}>✍️</Text>
            </View>

            <Text style={styles.stepEyebrow}>TON PROFIL</Text>
            <Text style={styles.stepTitle}>Présente-toi.</Text>
            <Text style={styles.stepDescription}>
              Explique en quelques mots ton activité, ton expérience
              et ce qui te distingue.
            </Text>

            <Text style={styles.fieldLabel}>Ta présentation</Text>

            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Bonjour, je suis artisan spécialisé dans..."
              placeholderTextColor="#A2ADA7"
              value={description}
              onChangeText={setDescription}
              multiline
              textAlignVertical="top"
              maxLength={500}
            />

            <Text style={styles.characterCount}>
              {description.length}/500 caractères
            </Text>

            <Text style={styles.optionalText}>
              Tu pourras compléter ta présentation plus tard.
            </Text>
          </View>
        )}

        {/* PHOTO DE PROFIL */}
        {step === 5 && (
          <View style={styles.stepContent}>
            <View style={styles.stepIcon}>
              <Text style={styles.stepEmoji}>🤝</Text>
            </View>

            <Text style={styles.stepEyebrow}>INSPIRER CONFIANCE</Text>
            <Text style={styles.stepTitle}>Ajoute une photo.</Text>
            <Text style={styles.stepDescription}>
              Un profil avec une photo est plus humain et permet
              aux clients de mieux te reconnaître.
            </Text>

            <TouchableOpacity
              style={styles.profilePhotoPicker}
              onPress={pickProfileImage}
              activeOpacity={0.8}
            >
              {profileImage?.uri ? (
                <Image
                  source={{ uri: profileImage.uri }}
                  style={styles.profilePhoto}
                />
              ) : (
                <>
                  <Text style={styles.profilePhotoIcon}>+</Text>
                  <Text style={styles.profilePhotoLabel}>
                    Ajouter une photo
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {profileImage && (
              <TouchableOpacity onPress={pickProfileImage}>
                <Text style={styles.changePhoto}>Changer de photo</Text>
              </TouchableOpacity>
            )}

            <Text style={styles.optionalText}>
              Tu peux aussi ajouter ta photo plus tard.
            </Text>
          </View>
        )}

        {/* PORTFOLIO */}
        {step === 6 && (
          <View style={styles.stepContent}>
            <View style={styles.stepIcon}>
              <Text style={styles.stepEmoji}>📸</Text>
            </View>

            <Text style={styles.stepEyebrow}>MONTRE TON TALENT</Text>
            <Text style={styles.stepTitle}>Tes réalisations.</Text>
            <Text style={styles.stepDescription}>
              Ajoute quelques photos de tes chantiers pour montrer
              concrètement la qualité de ton travail.
            </Text>

            <View style={styles.portfolioHeader}>
              <Text style={styles.fieldLabel}>Ta galerie</Text>
              <Text style={styles.portfolioCount}>
                {portfolio.length}/{MAX_PORTFOLIO_IMAGES}
              </Text>
            </View>

            <View style={styles.portfolioGrid}>
              {portfolio.map((image, index) => (
                <View key={`${image.uri}-${index}`} style={styles.portfolioItem}>
                  <Image
                    source={{ uri: image.uri }}
                    style={styles.portfolioImage}
                  />

                  <TouchableOpacity
                    style={styles.removeImage}
                    onPress={() => removePortfolioImage(index)}
                  >
                    <Text style={styles.removeImageText}>×</Text>
                  </TouchableOpacity>
                </View>
              ))}

              {portfolio.length < MAX_PORTFOLIO_IMAGES && (
                <TouchableOpacity
                  style={styles.addPortfolio}
                  onPress={pickPortfolioImages}
                >
                  <Text style={styles.addPortfolioIcon}>+</Text>
                  <Text style={styles.addPortfolioText}>Ajouter</Text>
                </TouchableOpacity>
              )}
            </View>

            <Text style={styles.optionalText}>
              Pas encore de photos ? Aucun problème, tu pourras les ajouter
              depuis ton profil.
            </Text>
          </View>
        )}

        <View style={styles.footer}>
          {step >= 3 && (
            <TouchableOpacity
              style={styles.skipButton}
              onPress={skipStep}
              disabled={loadingStep || loadingSubmit}
            >
              <Text style={styles.skipButtonText}>
                {step === 6 ? "Terminer sans ajouter de photos" : "Passer cette étape"}
              </Text>
            </TouchableOpacity>
          )}

          {renderFooterButton(
            step === 6 ? "Terminer mon inscription" : "Continuer"
          )}
        </View>
      </ScrollView>

      {/* RECHERCHE DE VILLES */}
      <Modal
        visible={showCityModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCityModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowCityModal(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={styles.cityModal}
            onPress={() => {}}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choisir une ville</Text>
              <TouchableOpacity onPress={() => setShowCityModal(false)}>
                <Text style={styles.modalClose}>×</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              data={cities}
              keyExtractor={(item) => item.code}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => selectCity(item)}
                  style={styles.cityItem}
                >
                  <Text style={styles.cityItemName}>{item.nom}</Text>
                  <Text style={styles.cityItemDepartment}>
                    {item.departement.code}
                  </Text>
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <Text style={styles.emptyCities}>
                  Aucune ville trouvée.
                </Text>
              }
            />
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAF9",
    paddingTop: Platform.OS === "ios" ? 60 : 40,
  },

  // BIENVENUE
  welcomeContainer: {
    flex: 1,
    backgroundColor: "#F8FAF9",
    paddingHorizontal: 26,
    paddingTop: Platform.OS === "ios" ? 65 : 45,
    paddingBottom: 35,
  },

  welcomeTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  logo: {
    fontFamily: "Montt",
    fontSize: 27,
    color: "#1A5B4F",
  },

  proBadge: {
    backgroundColor: "#E3F3EC",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },

  proBadgeText: {
    color: "#1A5B4F",
    fontSize: 10,
    fontFamily: "Mont",
    letterSpacing: 1,
  },

  welcomeContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  illustration: {
    width: 145,
    height: 145,
    borderRadius: 42,
    backgroundColor: "#ffffff",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },

  illustrationEmoji: {
    fontSize: 75,
  },

  illustrationDot: {
    position: "absolute",
    right: 15,
    top: 15,
    width: 15,
    height: 15,
    borderRadius: 20,
    backgroundColor: "#30A590",
  },

  welcomeEyebrow: {
    color: "#30A590",
    fontSize: 10,
    fontFamily: "Mont",
    letterSpacing: 1.8,
    marginBottom: 13,
  },

  welcomeTitle: {
    fontSize: 30,
    lineHeight: 40,
    color: "#173F36",
    fontFamily: "Montt",
    textAlign: "center",
    marginBottom: 12,
  },

  welcomeSubtitle: {
    fontSize: 14,
    lineHeight: 23,
    color: "#788780",
    fontFamily: "Mont",
    textAlign: "center",
  },

  benefits: {
    width: "100%",
    marginTop: 30,
    gap: 17,
  },

  benefitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  benefitCheck: {
    height: 25,
    width: 25,
    borderRadius: 20,
    backgroundColor: "#E3F3EC",
    alignItems: "center",
    justifyContent: "center",
  },

  benefitCheckText: {
    color: "#1A5B4F",
    fontWeight: "bold",
  },

  benefitText: {
    fontFamily: "Mont",
    fontSize: 13,
    color: "#315E51",
  },

  welcomeBottom: {
    width: "100%",
  },

  welcomeFootnote: {
    textAlign: "center",
    color: "#98A39D",
    fontSize: 11,
    fontFamily: "Mont",
    marginTop: 12,
  },

  // BARRE DE PROGRESSION
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    marginBottom: 16,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
    borderWidth: 1,
    borderColor: "#E9EFEB",
  },

  backButtonText: {
    color: "#1A5B4F",
    fontSize: 30,
    lineHeight: 34,
    marginTop: -4,
  },

  progressInfo: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  progressLabel: {
    color: "#819088",
    fontSize: 10,
    fontFamily: "Mont",
    letterSpacing: 1,
  },

  progressPercent: {
    color: "#1A5B4F",
    fontFamily: "Mont",
    fontSize: 12,
  },

  progressTrack: {
    height: 6,
    backgroundColor: "#E6EEE9",
    marginHorizontal: 24,
    borderRadius: 10,
    overflow: "hidden",
  },

  progressFill: {
    height: 6,
    backgroundColor: "#30A590",
    borderRadius: 10,
  },

  // CONTENU DES ÉTAPES
  scroll: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 22,
    paddingBottom: 35,
  },

  stepContent: {
    flex: 1,
  },

  stepIcon: {
    width: 58,
    height: 58,
    backgroundColor: "#E7F3ED",
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },

  stepEmoji: {
    fontSize: 27,
  },

  stepEyebrow: {
    color: "#30A590",
    fontSize: 10,
    fontFamily: "Mont",
    letterSpacing: 1.5,
    marginBottom: 12,
  },

  stepTitle: {
    fontSize: 28,
    lineHeight: 37,
    color: "#183E35",
    fontFamily: "Montt",
    marginBottom: 10,
  },

  stepDescription: {
    fontSize: 14,
    lineHeight: 23,
    color: "#7B8982",
    fontFamily: "Mont",
    marginBottom: 18,
  },

  fieldLabel: {
    color: "#315E51",
    fontFamily: "Mont",
    fontSize: 13,
    marginBottom: 10,
  },

  input: {
    width: "100%",
    minHeight: 55,
    borderWidth: 1,
    borderColor: "#E1EAE5",
    paddingHorizontal: 16,
    borderRadius: 15,
    backgroundColor: "#FFFFFF",
    fontSize: 15,
    color: "#244B40",
    fontFamily: "Mont",
  },

  textArea: {
    height: 145,
    paddingTop: 16,
  },

  characterCount: {
    alignSelf: "flex-end",
    color: "#9AA59F",
    fontSize: 11,
    fontFamily: "Mont",
    marginTop: 8,
  },

  infoBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EAF4EF",
    padding: 15,
    borderRadius: 14,
    marginTop: 17,
    gap: 10,
  },

  infoIcon: {
    fontSize: 18,
  },

  infoText: {
    flex: 1,
    color: "#52766B",
    fontFamily: "Mont",
    fontSize: 11,
    lineHeight: 18,
  },

  helperText: {
    color: "#98A39D",
    fontFamily: "Mont",
    fontSize: 11,
    marginTop: 12,
  },

  selectedCity: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EAF4EF",
    borderRadius: 13,
    padding: 13,
    marginTop: 12,
    gap: 10,
  },

  selectedCityIcon: {
    color: "#1A5B4F",
    fontWeight: "bold",
  },

  selectedCityText: {
    color: "#315E51",
    fontFamily: "Mont",
    fontSize: 12,
    flex: 1,
  },

  changeCity: {
    color: "#1A5B4F",
    fontFamily: "Mont",
    fontSize: 11,
  },

  // TAGS
  tagsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
    alignItems: "center",
    justifyContent: "center"
  },

  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: "#E1EAE5",
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
  },

  tagActive: {
    backgroundColor: "#E4F4ED",
    borderColor: "#30A590",
  },

  tagText: {
    color: "#53635B",
    fontFamily: "Mont",
    fontSize: 12,
  },

  tagTextActive: {
    color: "#1A5B4F",
  },

  tagCheck: {
    width: 17,
    height: 17,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#D5E1DA",
    alignItems: "center",
    justifyContent: "center",
  },

  tagCheckActive: {
    backgroundColor: "#30A590",
    borderColor: "#30A590",
  },

  tagCheckText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "bold",
  },

  selectionCount: {
    color: "#819088",
    fontFamily: "Mont",
    fontSize: 11,
    marginTop: 18,
  },

  optionalText: {
    color: "#98A39D",
    fontFamily: "Mont",
    fontSize: 11,
    lineHeight: 18,
    marginTop: 20,
  },

  // PHOTO DE PROFIL
  profilePhotoPicker: {
    width: 165,
    height: 165,
    borderRadius: 85,
    backgroundColor: "#E7F3ED",
    borderWidth: 2,
    borderColor: "#CDE5D9",
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    overflow: "hidden",
    marginTop: 12,
  },

  profilePhoto: {
    width: "100%",
    height: "100%",
  },

  profilePhotoIcon: {
    color: "#1A5B4F",
    fontSize: 42,
    fontWeight: "300",
  },

  profilePhotoLabel: {
    color: "#52766B",
    fontFamily: "Mont",
    fontSize: 11,
    marginTop: 7,
  },

  changePhoto: {
    color: "#1A5B4F",
    fontFamily: "Mont",
    fontSize: 12,
    textAlign: "center",
    marginTop: 15,
  },

  // PORTFOLIO
  portfolioHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  portfolioCount: {
    color: "#30A590",
    fontFamily: "Mont",
    fontSize: 12,
  },

  portfolioGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },

  portfolioItem: {
    width: "30%",
    aspectRatio: 1,
    borderRadius: 14,
    overflow: "hidden",
    position: "relative",
  },

  portfolioImage: {
    width: "100%",
    height: "100%",
  },

  removeImage: {
    position: "absolute",
    top: 5,
    right: 5,
    width: 24,
    height: 24,
    borderRadius: 15,
    backgroundColor: "rgba(20,35,29,0.75)",
    alignItems: "center",
    justifyContent: "center",
  },

  removeImageText: {
    color: "#FFFFFF",
    fontSize: 19,
    lineHeight: 22,
  },

  addPortfolio: {
    width: 90,
    height: 90,
    aspectRatio: 1,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#CDE5D9",
    borderStyle: "dashed",
    backgroundColor: "#F0F7F3",
    justifyContent: "center",
    alignItems: "center",
  },

  addPortfolioIcon: {
    color: "#1A5B4F",
    fontSize: 30,
  },

  addPortfolioText: {
    color: "#52766B",
    fontSize: 10,
    fontFamily: "Mont",
    marginTop: 3,
  },

  // BOUTONS
  footer: {
    marginTop: 20,
  },

  primaryButton: {
    width: "100%",
    minHeight: 57,
    backgroundColor: "#1A5B4F",
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    paddingHorizontal: 20,
    marginTop: 10,
  },

  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontFamily: "Mont",
  },

  primaryButtonArrow: {
    color: "#FFFFFF",
    fontSize: 21,
    position: "absolute",
    right: 20,
  },

  disabledButton: {
    opacity: 0.65,
  },

  skipButton: {
    alignItems: "center",
    padding: 10,
  },

  skipButtonText: {
    color: "#819088",
    fontSize: 12,
    fontFamily: "Montt",
  },

  // MODAL VILLES
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(17,38,31,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },

  cityModal: {
    width: "100%",
    maxHeight: "70%",
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 20,
  },

  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 15,
  },

  modalTitle: {
    color: "#183E35",
    fontSize: 18,
    fontFamily: "Montt",
  },

  modalClose: {
    fontSize: 27,
    color: "#819088",
  },

  cityItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#EDF1EE",
  },

  cityItemName: {
    color: "#315E51",
    fontFamily: "Mont",
    fontSize: 13,
  },

  cityItemDepartment: {
    color: "#98A39D",
    fontFamily: "Mont",
    fontSize: 12,
  },

  emptyCities: {
    color: "#98A39D",
    fontFamily: "Mont",
    textAlign: "center",
    padding: 20,
  },
});