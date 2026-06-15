import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { AppThemeColors } from '../../../../theme/colors';
import { useAppTheme } from '../../../../theme/ThemeModeContext';
import type { CreateStudentMyFeedPostPayload } from '../types/feed';

type Props = {
  visible: boolean;
  displayName: string;
  photoUrl?: string | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateStudentMyFeedPostPayload) => Promise<void>;
};

function formatComposerDate(value: Date) {
  const dateLabel = value.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return `${dateLabel.replace('.', '')} - ${value.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

export function MyFeedComposerModal({
  visible,
  displayName,
  photoUrl,
  isSubmitting,
  onClose,
  onSubmit,
}: Props) {
  const colors = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [openedAt, setOpenedAt] = useState(() => new Date());
  const [content, setContent] = useState('');
  const [showImageUrlInput, setShowImageUrlInput] = useState(false);
  const [imageUrl, setImageUrl] = useState('');

  useEffect(() => {
    if (!visible) {
      return;
    }

    setOpenedAt(new Date());
    setContent('');
    setShowImageUrlInput(false);
    setImageUrl('');
  }, [visible]);

  const publishedAtLabel = useMemo(() => formatComposerDate(openedAt), [openedAt]);
  const canSubmit = content.trim().length > 0 && !isSubmitting;
  const imagePreviewUrl = imageUrl.trim();

  async function handleSubmit() {
    if (!canSubmit) {
      return;
    }

    await onSubmit({
      conteudo: content.trim(),
      imagemUrl: imagePreviewUrl || null,
    });
  }

  function handleVideoInfo() {
    Alert.alert(
      'Video em breve',
      'Neste corte, o seu post ja pode ser publicado com texto e imagem por URL. Upload de video entra depois.',
    );
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <Pressable onPress={onClose} style={styles.headerButton} disabled={isSubmitting}>
            <MaterialCommunityIcons name="arrow-left" size={28} color={colors.heading} />
          </Pressable>

          <Text style={styles.headerTitle}>Novo post</Text>

          <Pressable
            onPress={handleSubmit}
            style={[styles.publishButton, !canSubmit ? styles.publishButtonDisabled : null]}
            disabled={!canSubmit}
          >
            <Text style={[styles.publishButtonText, !canSubmit ? styles.publishButtonTextDisabled : null]}>
              {isSubmitting ? 'Publicando...' : 'Publicar'}
            </Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.composerCard}>
            <View style={styles.identityRow}>
              <View style={styles.avatarFrame}>
                {photoUrl ? (
                  <Image source={{ uri: photoUrl }} style={styles.avatarImage} />
                ) : (
                  <MaterialCommunityIcons name="account-outline" size={34} color={colors.textMuted} />
                )}
              </View>

              <View style={styles.identityText}>
                <Text style={styles.displayName}>{displayName.toUpperCase()}</Text>
                <Text style={styles.publishedAt}>{publishedAtLabel}</Text>
              </View>
            </View>

            <TextInput
              style={styles.contentInput}
              placeholder="No que voce esta pensando?"
              placeholderTextColor={colors.textMuted}
              multiline
              textAlignVertical="top"
              value={content}
              onChangeText={setContent}
              editable={!isSubmitting}
              maxLength={2000}
            />

            {showImageUrlInput ? (
              <View style={styles.imageSection}>
                <Text style={styles.imageSectionLabel}>URL da imagem</Text>
                <TextInput
                  style={styles.imageUrlInput}
                  placeholder="https://..."
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={imageUrl}
                  onChangeText={setImageUrl}
                  editable={!isSubmitting}
                />

                {imagePreviewUrl ? (
                  <View style={styles.previewCard}>
                    <Image source={{ uri: imagePreviewUrl }} style={styles.previewImage} />
                  </View>
                ) : (
                  <Text style={styles.imageHint}>
                    Cole uma imagem publica para publicar com capa neste corte inicial.
                  </Text>
                )}
              </View>
            ) : null}
          </View>
        </ScrollView>

        <View style={styles.footerBar}>
          <Text style={styles.footerLabel}>Adicionar a sua publicacao</Text>
          <View style={styles.footerActions}>
            <Pressable
              style={[styles.footerIconButton, showImageUrlInput ? styles.footerIconButtonActive : null]}
              onPress={() => setShowImageUrlInput((current) => !current)}
              disabled={isSubmitting}
            >
              <MaterialCommunityIcons
                name="image-outline"
                size={24}
                color={showImageUrlInput ? colors.heading : colors.textMuted}
              />
            </Pressable>
            <Pressable style={styles.footerIconButton} onPress={handleVideoInfo} disabled={isSubmitting}>
              <MaterialCommunityIcons name="play-box-outline" size={24} color={colors.textMuted} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const createStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: '#F1F2F8',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 24,
      paddingTop: 20,
      paddingBottom: 18,
    },
    headerButton: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: '#FFFFFF',
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTitle: {
      flex: 1,
      color: colors.heading,
      fontSize: 26,
      fontWeight: '800',
    },
    publishButton: {
      minWidth: 96,
      minHeight: 42,
      paddingHorizontal: 16,
      borderRadius: 20,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    publishButtonDisabled: {
      backgroundColor: '#E7E8EE',
    },
    publishButtonText: {
      color: colors.heading,
      fontSize: 15,
      fontWeight: '800',
    },
    publishButtonTextDisabled: {
      color: colors.textMuted,
    },
    scroll: {
      flex: 1,
    },
    content: {
      paddingHorizontal: 24,
      paddingBottom: 140,
    },
    composerCard: {
      borderRadius: 24,
      backgroundColor: '#FFFFFF',
      paddingHorizontal: 22,
      paddingTop: 22,
      paddingBottom: 20,
      gap: 18,
    },
    identityRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
    },
    avatarFrame: {
      width: 72,
      height: 72,
      borderRadius: 18,
      backgroundColor: '#E4E5EB',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    avatarImage: {
      width: '100%',
      height: '100%',
    },
    identityText: {
      flex: 1,
      gap: 6,
    },
    displayName: {
      color: colors.heading,
      fontSize: 16,
      fontWeight: '900',
      letterSpacing: 0.4,
    },
    publishedAt: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '500',
    },
    contentInput: {
      minHeight: 220,
      color: colors.text,
      fontSize: 18,
      lineHeight: 28,
      paddingTop: 8,
      paddingBottom: 8,
    },
    imageSection: {
      gap: 12,
      paddingTop: 8,
    },
    imageSectionLabel: {
      color: colors.heading,
      fontSize: 14,
      fontWeight: '800',
    },
    imageUrlInput: {
      minHeight: 54,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: '#F6F7FA',
      paddingHorizontal: 16,
      color: colors.text,
      fontSize: 15,
    },
    imageHint: {
      color: colors.textMuted,
      fontSize: 13,
      lineHeight: 20,
    },
    previewCard: {
      borderRadius: 18,
      overflow: 'hidden',
      backgroundColor: '#E4E5EB',
    },
    previewImage: {
      width: '100%',
      aspectRatio: 1.4,
      backgroundColor: '#E4E5EB',
    },
    footerBar: {
      position: 'absolute',
      left: 24,
      right: 24,
      bottom: 26,
      minHeight: 78,
      borderRadius: 24,
      backgroundColor: '#FFFFFF',
      paddingHorizontal: 24,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 16,
      shadowColor: '#000000',
      shadowOpacity: 0.08,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 },
      elevation: 6,
    },
    footerLabel: {
      flex: 1,
      color: colors.heading,
      fontSize: 16,
      fontWeight: '700',
    },
    footerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    footerIconButton: {
      width: 42,
      height: 42,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    footerIconButtonActive: {
      backgroundColor: '#F4F5B9',
    },
  });
