import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Screen, Text, Button } from '@/components/ui';
import { TextField, Toggle } from '@/components/forms';
import { ImageUploadField } from '@/components/ImageUploadField';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/data/appStore';

/** Edit profile (§53). */
export default function EditProfileScreen() {
  const { spacing } = useTheme();
  const router = useRouter();
  const app = useApp();
  const [name, setName] = useState(app.profile.name);
  const [username, setUsername] = useState(app.profile.username);
  const [bio, setBio] = useState(app.profile.bio);
  const [isPrivate, setIsPrivate] = useState(app.profile.isPrivate);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(app.profile.avatarUrl);

  const save = () => {
    app.updateProfile({ name: name.trim(), username: username.trim().toLowerCase(), bio: bio.trim(), isPrivate, avatarUrl });
    router.back();
  };

  return (
    <Screen scroll contentStyle={{ gap: spacing.md }}>
      <Text variant="title">Editar perfil</Text>
      <ImageUploadField label="Foto de perfil" bucket="avatars" value={avatarUrl} onChange={setAvatarUrl} shape="circle" />
      <TextField label="Nome" value={name} onChangeText={setName} />
      <TextField label="Nome de usuário" value={username} onChangeText={setUsername} autoCapitalize="none" />
      <TextField label="Bio" value={bio} onChangeText={setBio} multiline style={{ minHeight: 80 }} />
      <Toggle label="Conta privada" value={isPrivate} onValueChange={setIsPrivate} />
      <Button title="Salvar" onPress={save} />
    </Screen>
  );
}
