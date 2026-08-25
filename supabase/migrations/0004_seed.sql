-- 0004 — reference seeds (§35, §36): muscle groups, feature flags, exercise library.
-- Generated from src/data/exercises.ts (keep IDs in sync). Global rows (owner_id null).

insert into muscle_groups (id, label) values
  ('chest', 'Peito'),
  ('back', 'Costas'),
  ('legs', 'Pernas'),
  ('quads', 'Quadríceps'),
  ('hamstrings', 'Posteriores'),
  ('glutes', 'Glúteos'),
  ('shoulders', 'Ombros'),
  ('biceps', 'Bíceps'),
  ('triceps', 'Tríceps'),
  ('abs', 'Abdômen'),
  ('forearms', 'Antebraço'),
  ('calves', 'Panturrilha'),
  ('lower_back', 'Lombar'),
  ('traps', 'Trapézio'),
  ('cardio', 'Cardio'),
  ('full_body', 'Corpo inteiro')
on conflict (id) do update set label = excluded.label;

insert into feature_flags (key, enabled) values
  ('nutrition_ai', false),
  ('workout_ai', false),
  ('photo_food_scan', false),
  ('garmin_integration', false),
  ('apple_health', false),
  ('pdf_export', false),
  ('referrals_rewards', true)
on conflict (key) do nothing;

insert into exercises (id, owner_id, name, aliases, primary_muscle, secondary_muscles, equipment, difficulty, register_type, unilateral, instructions, common_mistakes, is_custom) values
  ('ex_supino_reto_maquina', null, 'Supino reto máquina', array['Chest press','Supino máquina']::text[], 'chest', array['triceps','shoulders']::text[], 'machine', 'beginner', 'weight_reps', false, array['Ajuste o banco de forma que as pegadas fiquem na linha do peito.','Mantenha as escápulas retraídas e apoiadas.','Empurre de forma controlada até quase estender os cotovelos.','Retorne lentamente controlando a fase excêntrica.']::text[], array['Descer rápido demais','Tirar os ombros do apoio']::text[], false),
  ('ex_supino_reto_halteres', null, 'Supino reto com halteres', array[]::text[], 'chest', array['triceps','shoulders']::text[], 'dumbbell', 'intermediate', 'weight_reps', false, array['Deite no banco com um halter em cada mão sobre o peito.','Desça os halteres até a linha do peito mantendo controle.','Empurre de volta sem travar os cotovelos.']::text[], array[]::text[], false),
  ('ex_supino_reto_barra', null, 'Supino reto com barra', array[]::text[], 'chest', array['triceps','shoulders']::text[], 'barbell', 'intermediate', 'weight_reps', false, array['Deite no banco com a barra na linha dos olhos.','Pegada pouco mais aberta que os ombros.','Desça até tocar o peito e empurre de volta.']::text[], array[]::text[], false),
  ('ex_supino_inclinado_maquina', null, 'Supino inclinado máquina', array[]::text[], 'chest', array['shoulders','triceps']::text[], 'machine', 'beginner', 'weight_reps', false, array['Ajuste o assento.','Empurre para cima e à frente.','Retorne controlando.']::text[], array[]::text[], false),
  ('ex_crucifixo_maquina', null, 'Crucifixo máquina (peck deck)', array[]::text[], 'chest', array[]::text[], 'machine', 'beginner', 'weight_reps', false, array['Cotovelos levemente flexionados.','Aproxime os braços à frente.','Retorne controlando.']::text[], array[]::text[], false),
  ('ex_crossover', null, 'Crossover na polia', array[]::text[], 'chest', array['shoulders']::text[], 'cable', 'intermediate', 'weight_reps', false, array['Incline levemente o tronco.','Cruze as mãos à frente.','Controle o retorno.']::text[], array[]::text[], false),
  ('ex_flexao', null, 'Flexão de braço', array[]::text[], 'chest', array['triceps','shoulders','abs']::text[], 'bodyweight', 'beginner', 'reps', false, array['Mãos na largura dos ombros.','Desça o corpo alinhado.','Empurre de volta.']::text[], array[]::text[], false),
  ('ex_triceps_corda', null, 'Tríceps corda na polia', array[]::text[], 'triceps', array[]::text[], 'cable', 'beginner', 'weight_reps', false, array['Cotovelos junto ao corpo.','Estenda abrindo a corda no fim.','Retorne controlando.']::text[], array[]::text[], false),
  ('ex_triceps_unilateral', null, 'Tríceps unilateral na polia', array[]::text[], 'triceps', array[]::text[], 'cable', 'intermediate', 'weight_reps', true, array['Uma mão por vez.','Estenda o cotovelo.','Controle o retorno.']::text[], array[]::text[], false),
  ('ex_puxada_frente', null, 'Puxada frontal', array[]::text[], 'back', array['biceps']::text[], 'cable', 'beginner', 'weight_reps', false, array['Pegada aberta.','Puxe até a linha do queixo.','Controle a subida.']::text[], array[]::text[], false),
  ('ex_remada_maquina', null, 'Remada máquina', array[]::text[], 'back', array['biceps']::text[], 'machine', 'beginner', 'weight_reps', false, array['Peito apoiado.','Puxe aproximando as escápulas.','Retorne controlando.']::text[], array[]::text[], false),
  ('ex_rosca_direta', null, 'Rosca direta com barra', array[]::text[], 'biceps', array['forearms']::text[], 'barbell', 'beginner', 'weight_reps', false, array['Cotovelos fixos.','Suba a barra.','Desça controlando.']::text[], array[]::text[], false),
  ('ex_agachamento', null, 'Agachamento livre', array[]::text[], 'quads', array['glutes','hamstrings','lower_back']::text[], 'barbell', 'advanced', 'weight_reps', false, array['Barra apoiada no trapézio.','Desça até a coxa paralela.','Suba empurrando o chão.']::text[], array[]::text[], false),
  ('ex_leg_press', null, 'Leg press 45°', array[]::text[], 'quads', array['glutes','hamstrings']::text[], 'machine', 'beginner', 'weight_reps', false, array['Pés na largura dos ombros.','Desça controlando.','Empurre sem travar joelhos.']::text[], array[]::text[], false),
  ('ex_cadeira_extensora', null, 'Cadeira extensora', array[]::text[], 'quads', array[]::text[], 'machine', 'beginner', 'weight_reps', false, array['Ajuste o encosto.','Estenda os joelhos.','Retorne controlando.']::text[], array[]::text[], false),
  ('ex_desenvolvimento_maquina', null, 'Desenvolvimento máquina', array[]::text[], 'shoulders', array['triceps']::text[], 'machine', 'beginner', 'weight_reps', false, array['Costas apoiadas.','Empurre para cima.','Desça controlando.']::text[], array[]::text[], false),
  ('ex_esteira', null, 'Esteira', array[]::text[], 'cardio', array['legs']::text[], 'cardio_machine', 'beginner', 'time', false, array['Ajuste a velocidade.','Mantenha a postura ereta.']::text[], array[]::text[], false),
  ('ex_barra_fixa', null, 'Barra fixa', array[]::text[], 'back', array['biceps']::text[], 'bodyweight', 'advanced', 'reps', false, array['Pegada pronada.','Puxe até o queixo passar a barra.','Desça controlando.']::text[], array[]::text[], false),
  ('ex_levantamento_terra', null, 'Levantamento terra', array[]::text[], 'back', array['glutes','hamstrings','lower_back','traps']::text[], 'barbell', 'advanced', 'weight_reps', false, array['Coluna neutra.','Empurre o chão e estenda quadril.','Desça controlando.']::text[], array[]::text[], false),
  ('ex_encolhimento', null, 'Encolhimento com halteres', array[]::text[], 'traps', array[]::text[], 'dumbbell', 'beginner', 'weight_reps', false, array['Eleve os ombros.','Segure no topo.','Desça controlando.']::text[], array[]::text[], false),
  ('ex_rosca_alternada', null, 'Rosca alternada', array[]::text[], 'biceps', array['forearms']::text[], 'dumbbell', 'beginner', 'weight_reps', true, array['Alterne os braços.','Cotovelo fixo.','Controle a descida.']::text[], array[]::text[], false),
  ('ex_rosca_punho', null, 'Rosca de punho', array[]::text[], 'forearms', array[]::text[], 'dumbbell', 'beginner', 'weight_reps', false, array['Apoie os antebraços.','Flexione os punhos.','Controle.']::text[], array[]::text[], false),
  ('ex_triceps_testa', null, 'Tríceps testa', array[]::text[], 'triceps', array[]::text[], 'barbell', 'intermediate', 'weight_reps', false, array['Deitado, desça a barra à testa.','Estenda os cotovelos.']::text[], array[]::text[], false),
  ('ex_mergulho', null, 'Mergulho no banco', array[]::text[], 'triceps', array['chest','shoulders']::text[], 'bodyweight', 'beginner', 'reps', false, array['Mãos no banco.','Desça flexionando cotovelos.','Empurre de volta.']::text[], array[]::text[], false),
  ('ex_elevacao_lateral', null, 'Elevação lateral', array[]::text[], 'shoulders', array[]::text[], 'dumbbell', 'beginner', 'weight_reps', false, array['Eleve os braços até a linha dos ombros.','Controle a descida.']::text[], array[]::text[], false),
  ('ex_desenvolvimento_halteres', null, 'Desenvolvimento com halteres', array[]::text[], 'shoulders', array['triceps']::text[], 'dumbbell', 'intermediate', 'weight_reps', false, array['Empurre os halteres acima da cabeça.','Desça controlando.']::text[], array[]::text[], false),
  ('ex_agachamento_hack', null, 'Hack squat', array[]::text[], 'quads', array['glutes']::text[], 'machine', 'intermediate', 'weight_reps', false, array['Pés na plataforma.','Desça controlando.','Empurre sem travar.']::text[], array[]::text[], false),
  ('ex_cadeira_flexora', null, 'Cadeira flexora', array[]::text[], 'hamstrings', array[]::text[], 'machine', 'beginner', 'weight_reps', false, array['Flexione os joelhos.','Controle o retorno.']::text[], array[]::text[], false),
  ('ex_stiff', null, 'Stiff com barra', array[]::text[], 'hamstrings', array['glutes','lower_back']::text[], 'barbell', 'intermediate', 'weight_reps', false, array['Joelhos semiflexionados.','Desça a barra rente às pernas.','Suba estendendo o quadril.']::text[], array[]::text[], false),
  ('ex_elevacao_pelvica', null, 'Elevação pélvica', array[]::text[], 'glutes', array['hamstrings']::text[], 'barbell', 'beginner', 'weight_reps', false, array['Apoie as costas no banco.','Estenda o quadril.','Contraia no topo.']::text[], array[]::text[], false),
  ('ex_panturrilha_pe', null, 'Panturrilha em pé', array[]::text[], 'calves', array[]::text[], 'machine', 'beginner', 'weight_reps', false, array['Eleve os calcanhares.','Pausa no topo.','Desça alongando.']::text[], array[]::text[], false),
  ('ex_abdominal', null, 'Abdominal supra', array[]::text[], 'abs', array[]::text[], 'bodyweight', 'beginner', 'reps', false, array['Deite com joelhos flexionados.','Eleve o tronco.','Desça controlando.']::text[], array[]::text[], false),
  ('ex_prancha', null, 'Prancha', array[]::text[], 'abs', array['lower_back']::text[], 'bodyweight', 'beginner', 'time', false, array['Apoie antebraços e pontas dos pés.','Mantenha o corpo alinhado.']::text[], array[]::text[], false),
  ('ex_hiperextensao', null, 'Hiperextensão lombar', array[]::text[], 'lower_back', array['glutes']::text[], 'bodyweight', 'beginner', 'reps', false, array['No banco romano, desça o tronco.','Suba até alinhar a coluna.']::text[], array[]::text[], false),
  ('ex_burpee', null, 'Burpee', array[]::text[], 'full_body', array['chest','quads','cardio']::text[], 'bodyweight', 'intermediate', 'reps', false, array['Agache, prancha, flexão, salte.']::text[], array[]::text[], false),
  ('ex_bike', null, 'Bicicleta ergométrica', array[]::text[], 'cardio', array['legs']::text[], 'cardio_machine', 'beginner', 'time', false, array['Ajuste a resistência.','Mantenha a cadência.']::text[], array[]::text[], false)
on conflict (id) do update set
  name = excluded.name, primary_muscle = excluded.primary_muscle,
  secondary_muscles = excluded.secondary_muscles, equipment = excluded.equipment,
  instructions = excluded.instructions;
