/**
 * Antrenman listesi okuma ölçümü için örnekler. Antrenörlerin WhatsApp'tan, PDF'ten veya kâğıttan verdiği
 * biçimler taklit edilerek elle yazıldı; gerçek bir kişinin listesi değildir.
 * expect satırı: "id setxtekrar [r=dinlenme] [w=kg] [rir=] [min=dk]" · "?" = kütüphanede karşılığı yok
 */
export interface WorkoutCase { name: string; text: string; expect: { days: string[]; weekdays?: number[][]; items: string[][] } }
const B = 'Barbell_Bench_Press_-_Medium_Grip';
const IB = 'Barbell_Incline_Bench_Press_-_Medium_Grip';
export const WORKOUTS: WorkoutCase[] = [
  {
    name: 'WhatsApp, haftanın günleri',
    text: `Merhaba programın bu 💪
PAZARTESİ - GÖĞÜS / ARKA KOL
1- Bench Press 4x10
2- Eğimli Dambıl Press 3x12
3- Kablo Cross 3x15
4- Şınav 3xmax
5- Halat Pushdown 4x12

ÇARŞAMBA - SIRT / ÖN KOL
1- Lat Pulldown 4x10
2- Barbell Row 4x8
3- Tek Kol Dambıl Row 3x12
4- Barbell Curl 3x10
5- Hammer Curl 3x12

CUMA - BACAK / OMUZ
1- Squat 4x8
2- Leg Press 4x12
3- Leg Curl 3x12
4- Omuz Press 4x10
5- Yana Açış 4x15
Set arası dinlenme 60-90 sn`,
    expect: { days: ['Göğüs / Arka Kol', 'Sırt / Ön Kol', 'Bacak / Omuz'], weekdays: [[0], [2], [4]], items: [
      [`${B} 4x10`, 'Incline_Dumbbell_Press 3x12', 'Cable_Crossover 3x15', 'Pushups 3xmax', 'Triceps_Pushdown_-_Rope_Attachment 4x12'],
      ['Wide-Grip_Lat_Pulldown 4x10', 'Bent_Over_Barbell_Row 4x8', 'One-Arm_Dumbbell_Row 3x12', 'Barbell_Curl 3x10', 'Hammer_Curls 3x12'],
      ['Barbell_Squat 4x8', 'Leg_Press 4x12', 'Lying_Leg_Curls 3x12', 'Dumbbell_Shoulder_Press 4x10', 'Side_Lateral_Raise 4x15']] },
  },
  {
    name: 'İngilizce push/pull/legs',
    text: `Push Day
Barbell Bench Press - 4 sets x 6-8 reps, rest 2 min
Incline DB Press - 3 sets x 8-10 reps, rest 90 sec
Seated Shoulder Press 3x10
Lateral Raises 4x12-15 (rest 60s)
Rope Pushdowns 3 x 12-15
Overhead Triceps Extension 3x12

Pull Day
Pull-ups 4xAMRAP
Bent Over Rows 4 x 8 @ 60kg
Seated Cable Row 3x10-12
Face Pulls 3x15
EZ Bar Curl 3x10
Hammer Curls 3x12

Leg Day
Back Squat 5x5 100kg RPE 8
Romanian Deadlift 3x8-10
Leg Extension 3x15
Seated Leg Curl 3x12
Standing Calf Raise 4x15`,
    expect: { days: ['Push Day', 'Pull Day', 'Leg Day'], items: [
      [`${B} 4x6-8 r=120`, 'Incline_Dumbbell_Press 3x8-10 r=90', 'Dumbbell_Shoulder_Press 3x10', 'Side_Lateral_Raise 4x12-15 r=60', 'Triceps_Pushdown_-_Rope_Attachment 3x12-15', 'Standing_Dumbbell_Triceps_Extension 3x12'],
      ['Pullups 4xmax', 'Bent_Over_Barbell_Row 4x8 w=60', 'Seated_Cable_Rows 3x10-12', 'Face_Pull 3x15', 'EZ-Bar_Curl 3x10', 'Hammer_Curls 3x12'],
      ['Barbell_Squat 5x5 w=100 rir=2', 'Romanian_Deadlift 3x8-10', 'Leg_Extensions 3x15', 'Seated_Leg_Curl 3x12', 'Standing_Calf_Raises 4x15']] },
  },
  {
    name: 'Tablo (OCR sekmeli)',
    text: `ANTRENMAN PROGRAMI
Ad Soyad: ........
1. GÜN
Hareket\tSet\tTekrar\tDinlenme
Koşu Bandı\t1\t10 dk\t-
Barbell Squat\t4\t8-10\t120 sn
Leg Extension\t3\t12-15\t60 sn
Göğüs Press\t4\t10\t90 sn
Plank\t3\t45 sn\t45 sn
2. GÜN
Hareket\tSet\tTekrar\tDinlenme
Deadlift\t4\t6\t180 sn
Lat Pulldown\t3\t10-12\t90 sn
Dumbbell Shoulder Press\t3\t10\t90 sn
Mekik\t3\t20\t45 sn`,
    expect: { days: ['1. Gün', '2. Gün'], items: [
      ['Walking_Treadmill min=10', 'Barbell_Squat 4x8-10 r=120', 'Leg_Extensions 3x12-15 r=60', `${B} 4x10 r=90`, 'Plank 3xmax r=45'],
      ['Barbell_Deadlift 4x6 r=180', 'Wide-Grip_Lat_Pulldown 3x10-12 r=90', 'Dumbbell_Shoulder_Press 3x10 r=90', 'Crunches 3x20 r=45']] },
  },
  {
    name: 'PDF tablo (tek boşluk)',
    text: `Kişiye Özel Program
Full Body A
Egzersiz Set Tekrar Dinlenme
Bench Press 3 8-12 90
Seated Cable Row 3 10-12 90
Leg Press 4 12 120
Lateral Raise 3 15 60
Full Body B
Egzersiz Set Tekrar Dinlenme
Incline Dumbbell Press 3 10 90
Lat Pulldown 3 12 90
Bulgarian Split Squat 3 10 90
Biceps Curl 3 12 60
Triceps Pushdown 3 12 60`,
    expect: { days: ['Full Body A', 'Full Body B'], items: [
      [`${B} 3x8-12 r=90`, 'Seated_Cable_Rows 3x10-12 r=90', 'Leg_Press 4x12 r=120', 'Side_Lateral_Raise 3x15 r=60'],
      ['Incline_Dumbbell_Press 3x10 r=90', 'Wide-Grip_Lat_Pulldown 3x12 r=90', 'Split_Squat_with_Dumbbells 3x10 r=90', 'Dumbbell_Bicep_Curl 3x12 r=60', 'Triceps_Pushdown 3x12 r=60']] },
  },
  {
    name: 'Piramit ve alt satır',
    text: `Gün 1: Göğüs
Bench Press
4x12-10-8-6
Incline Bench Press
4 set 10 tekrar
Pec Deck
3 set 15 tekrar
Gün 2: Sırt
Barfiks
4 set tükeniş
T-Bar Row
12-10-8-8
Hiperekstansiyon 3x15`,
    expect: { days: ['Gün 1: Göğüs', 'Gün 2: Sırt'], items: [
      [`${B} 4x6-12`, `${IB} 4x10`, 'Butterfly 3x15'],
      ['Pullups 4xmax', 'T-Bar_Row_with_Handle 4x8-12', 'Hyperextensions_Back_Extensions 3x15']] },
  },
  {
    name: 'Ev programı, tek gün',
    text: `Ev antrenmanı (her gün yapılabilir)
Isınma
İp atlama 5 dk
Jumping jack 3x30 sn
Ana bölüm
Vücut ağırlığıyla squat 4x20
Şınav 4x12
Lunge 3x12
Glute bridge 3x20
Plank 3x60 sn
Mountain climber 3x30 sn
Burpee 3x10
Soğuma
Hafif yürüyüş 5 dk`,
    expect: { days: ['Ev antrenmanı (her gün yapılabilir)'], items: [[
      'Rope_Jumping min=5', 'Jumping_Jacks 3xmax', 'Bodyweight_Squat 4x20', 'Pushups 4x12', 'Dumbbell_Lunges 3x12', 'Butt_Lift_Bridge 3x20', 'Plank 3xmax', 'Mountain_Climbers 3xmax', 'Burpees 3x10', 'Walking_Treadmill min=5']] },
  },
  {
    name: 'Kısaltmalar ve yazım hataları',
    text: `A Günü
benc press 4*8
incline db press 3*10
ohp 4*6
lat pulldwn 3*12
squad 4*8
rdl 3*10
B Günü
dead lift 3*5
dambil row 3*10
leg pres 4*15
skull crusher 3*12
z bar curl 3*12
calf raise 5*15`,
    expect: { days: ['A Günü', 'B Günü'], items: [
      [`${B} 4x8`, 'Incline_Dumbbell_Press 3x10', 'Standing_Military_Press 4x6', 'Wide-Grip_Lat_Pulldown 3x12', 'Barbell_Squat 4x8', 'Romanian_Deadlift 3x10'],
      ['Barbell_Deadlift 3x5', 'One-Arm_Dumbbell_Row 3x10', 'Leg_Press 4x15', 'Lying_Triceps_Press 3x12', 'EZ-Bar_Curl 3x12', 'Standing_Calf_Raises 5x15']] },
  },
  {
    name: 'Upper/Lower, RIR ve kg',
    text: `UPPER A (Pazartesi, Perşembe)
• Bench Press – 4 × 6–8 – 70 kg – RIR 2 – 2 dk dinlenme
• Chest Supported Row – 3 × 8–10 – RIR 1 – 90 sn dinlenme
• Machine Shoulder Press – 3 × 10–12 – RIR 1
• Cable Lateral Raise – 3 × 12–15 – 0-1 RIR
• Preacher Curl – 3 × 10–12

LOWER A (Salı, Cuma)
• Hack Squat – 4 × 8–10 – RIR 2 – dinlenme: 2:30
• Seated Leg Curl – 4 × 10–12 – RIR 1
• Hip Thrust – 3 × 8–12 – 80 kg
• Seated Calf Raise – 4 × 12–15
• Cable Crunch – 3 × 12–15`,
    expect: { days: ['UPPER A', 'LOWER A'], weekdays: [[0, 3], [1, 4]], items: [
      [`${B} 4x6-8 w=70 rir=2 r=120`, 'Dumbbell_Incline_Row 3x8-10 rir=1 r=90', 'Machine_Shoulder_Military_Press 3x10-12 rir=1', 'Cable_Seated_Lateral_Raise 3x12-15 rir=0', 'Preacher_Curl 3x10-12'],
      ['Hack_Squat 4x8-10 rir=2 r=150', 'Seated_Leg_Curl 4x10-12 rir=1', 'Barbell_Hip_Thrust 3x8-12 w=80', 'Seated_Calf_Raise 4x12-15', 'Cable_Crunch 3x12-15']] },
  },
  {
    name: 'Kas grubu başlıklı, kardiyo ile',
    text: `GÖĞÜS
Smith Machine Bench Press 4x10
Dips 3x10
SIRT
Cable Row 4x12
Dumbbell Pullover 3x12
BACAK
Goblet Squat 4x12
Adductor 3x15
Abductor 3x15
KARDİYO
Eliptik 20 dk
Koşu bandı 30 dk 5,5 km/s %6 eğim`,
    expect: { days: ['Göğüs', 'Sırt', 'Bacak', 'Kardiyo'], items: [
      ['Smith_Machine_Bench_Press 4x10', 'Dips_-_Chest_Version 3x10'], ['Seated_Cable_Rows 4x12', 'Bent-Arm_Dumbbell_Pullover 3x12'],
      ['Goblet_Squat 4x12', 'Thigh_Adductor 3x15', 'Thigh_Abductor 3x15'], ['Elliptical_Trainer min=20', 'Walking_Treadmill min=30']] },
  },
  {
    name: 'Set sonra, tekrar önce; Türkçe hareket adları',
    text: `Salı: Omuz + Karın
Oturarak dambıl omuz press: 3 set 10 tekrar
Öne açış: 3 set 12 tekrar
Arka omuz açış: 3 set 15 tekrar
Omuz silkme: 4 set 12 tekrar
Asılarak bacak kaldırma: 3 set 12 tekrar
Rus twist: 3 set 20 tekrar
Perşembe: Bacak
Bacak açma: 4 set 12 tekrar
Yatarak bacak bükme: 4 set 12 tekrar
Romen deadlift: 3 set 10 tekrar
Baldır kaldırma: 4 set 20 tekrar
Pazar: Dinlenme`,
    expect: { days: ['Omuz + Karın', 'Bacak'], weekdays: [[1], [3]], items: [
      ['Dumbbell_Shoulder_Press 3x10', 'Front_Dumbbell_Raise 3x12', 'Reverse_Flyes 3x15', 'Dumbbell_Shrug 4x12', 'Hanging_Leg_Raise 3x12', 'Russian_Twist 3x20'],
      ['Leg_Extensions 4x12', 'Lying_Leg_Curls 4x12', 'Romanian_Deadlift 3x10', 'Standing_Calf_Raises 4x20']] },
  },
  {
    name: 'Süperset kodları (A1/A2) ve notlar',
    text: `Day 1
A1. Incline Barbell Press 4x8 (3 sn iniş)
A2. Chin-ups 4x8
B1. Dumbbell Fly 3x12
B2. Straight Arm Pulldown 3x12
C. Reverse Pec Deck 3x15-20
Day 2
A1. Front Squat 4x6
A2. Lying Leg Curl 4x8
B1. Walking Lunges 3x12 each leg
C. Ab Wheel 3x10
Cardio: Stairmaster 15 min`,
    expect: { days: ['Day 1', 'Day 2'], items: [
      [`${IB} 4x8`, 'Chin-Up 4x8', 'Dumbbell_Flyes 3x12', 'Straight-Arm_Pulldown 3x12', 'Reverse_Machine_Flyes 3x15-20'],
      ['Front_Barbell_Squat 4x6', 'Lying_Leg_Curls 4x8', 'Dumbbell_Lunges 3x12', 'Ab_Roller 3x10', 'Stairmaster min=15']] },
  },
  {
    name: 'OCR rakam karışmaları',
    text: `PAZARTESI
Bench Press 4xl0
Lat Pulldown 3xI2
Leg Press 4x1O
CUMA
Deadlift 3x 5
Barbell Curl 3 x l2
Triceps Pushdown 3x l5`,
    expect: { days: ['Pazartesi', 'Cuma'], weekdays: [[0], [4]], items: [
      [`${B} 4x10`, 'Wide-Grip_Lat_Pulldown 3x12', 'Leg_Press 4x10'], ['Barbell_Deadlift 3x5', 'Barbell_Curl 3x12', 'Triceps_Pushdown 3x15']] },
  },
  {
    name: 'Bilinmeyen hareketler kullanıcıya kalır',
    text: `Gün 1
Bench Press 4x8
Zıpzıp kaplan duruşu 3x10
Leg Press 3x12
Gün 2
Landmine Meadows Row 3x10
Squat 3x5`,
    expect: { days: ['Gün 1', 'Gün 2'], items: [[`${B} 4x8`, '? 3x10', 'Leg_Press 3x12'], ['? 3x10', 'Barbell_Squat 3x5']] },
  },
  // ── Aşağıdakiler ayrıştırıcı bittikten sonra yazıldı (ilk denemedeki sonuç README'de) ──
  {
    name: 'Sonradan: 3 günlük başlangıç',
    text: `Başlangıç seviyesi programı
Antrenör: ---
1. Antrenman
- Leg press: 3x12 (40 kg)
- Makinede göğüs press: 3x12
- Lat pulldown: 3x12
- Dambıl omuz press: 3x10
- Plank: 3x30 saniye
2. Antrenman
- Goblet squat 3x10
- Eğimli dambıl press 3x10
- Oturarak kablo row 3x12
- Leg curl 3x12
- Crunch 3x15
3. Antrenman
- Romen deadlift 3x10
- Şınav 3x10
- Tek kol dambıl row 3x10
- Yana açış 3x15
- Bisiklet 15 dk`,
    expect: { days: ['1. Antrenman', '2. Antrenman', '3. Antrenman'], items: [
      ['Leg_Press 3x12 w=40', 'Machine_Bench_Press 3x12', 'Wide-Grip_Lat_Pulldown 3x12', 'Dumbbell_Shoulder_Press 3x10', 'Plank 3xmax'],
      ['Goblet_Squat 3x10', 'Incline_Dumbbell_Press 3x10', 'Seated_Cable_Rows 3x12', 'Lying_Leg_Curls 3x12', 'Crunches 3x15'],
      ['Romanian_Deadlift 3x10', 'Pushups 3x10', 'One-Arm_Dumbbell_Row 3x10', 'Side_Lateral_Raise 3x15', 'Bicycling_Stationary min=15']] },
  },
  {
    name: 'Sonradan: İngilizce, gün adı ve kısa dinlenme',
    text: `Monday – Chest & Triceps
Flat Barbell Bench Press: 4 sets, 8-10 reps, 90s
Incline Dumbbell Press: 3 sets, 10-12 reps, 60s
Cable Fly: 3 sets, 12-15 reps, 60s
Triceps Dips: 3 sets, 10 reps
Wednesday – Back & Biceps
Deadlift: 4 sets, 5 reps, 3 min
Pull Up: 3 sets, 8 reps
T-Bar Row: 3 sets, 10 reps
Alternating Dumbbell Curl: 3 sets, 12 reps
Friday – Legs
Leg Press: 4 sets, 10 reps
Bulgarian Split Squat: 3 sets, 10 reps
Lying Leg Curl: 3 sets, 12 reps
Hip Thrust: 3 sets, 10 reps
Sunday – Rest`,
    expect: { days: ['Chest & Triceps', 'Back & Biceps', 'Legs'], weekdays: [[0], [2], [4]], items: [
      [`${B} 4x8-10 r=90`, 'Incline_Dumbbell_Press 3x10-12 r=60', 'Cable_Crossover 3x12-15 r=60', 'Dips_-_Triceps_Version 3x10'],
      ['Barbell_Deadlift 4x5 r=180', 'Pullups 3x8', 'T-Bar_Row_with_Handle 3x10', 'Dumbbell_Alternate_Bicep_Curl 3x12'],
      ['Leg_Press 4x10', 'Split_Squat_with_Dumbbells 3x10', 'Lying_Leg_Curls 3x12', 'Barbell_Hip_Thrust 3x10']] },
  },
  {
    name: 'Sonradan: tablo, ağırlık sütunu ve sıra no',
    text: `PAZARTESİ (İTİŞ)
No\tEgzersiz\tSet\tTekrar\tKg\tDinlenme
1\tBench Press\t4\t8\t60\t120
2\tOmuz Press Makinesi\t3\t10\t30\t90
3\tKelebek\t3\t12\t35\t60
4\tTriceps Pushdown\t3\t12\t20\t60
PERŞEMBE (ÇEKİŞ)
No\tEgzersiz\tSet\tTekrar\tKg\tDinlenme
1\tBarbell Row\t4\t8\t50\t120
2\tLat Çekiş\t3\t10\t45\t90
3\tFace Pull\t3\t15\t15\t60
4\tEZ Bar Curl\t3\t10\t20\t60`,
    expect: { days: ['İtiş', 'Çekiş'], weekdays: [[0], [3]], items: [
      [`${B} 4x8 w=60 r=120`, 'Machine_Shoulder_Military_Press 3x10 w=30 r=90', 'Butterfly 3x12 w=35 r=60', 'Triceps_Pushdown 3x12 w=20 r=60'],
      ['Bent_Over_Barbell_Row 4x8 w=50 r=120', 'Wide-Grip_Lat_Pulldown 3x10 w=45 r=90', 'Face_Pull 3x15 w=15 r=60', 'EZ-Bar_Curl 3x10 w=20 r=60']] },
  },
  {
    name: 'Sonradan: serbest konuşma dili',
    text: `Hocam selam, bu haftaki antrenmanın:
gün 1 göğüs arka kol
4 set 10 tekrar bench press
3 set 12 tekrar incline dumbell press
3 set 15 tekrar cable crossover
3 set 12 tekrar halat pushdown
sonra 20 dakika yürüyüş
gün 2 bacak
5 set 5 tekrar squat
3 set 10 tekrar lunge
4 set 15 tekrar kalf raise
Kolay gelsin!`,
    expect: { days: ['gün 1 göğüs arka kol', 'gün 2 bacak'], items: [
      [`${B} 4x10`, 'Incline_Dumbbell_Press 3x12', 'Cable_Crossover 3x15', 'Triceps_Pushdown_-_Rope_Attachment 3x12', 'Walking_Treadmill min=20'],
      ['Barbell_Squat 5x5', 'Dumbbell_Lunges 3x10', 'Standing_Calf_Raises 4x15']] },
  },
];
