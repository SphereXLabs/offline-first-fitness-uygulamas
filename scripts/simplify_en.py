"""İngilizce anlatımı çevirmeden önce salon argosunu tek anlamlı sözcüklere indirger."""
import re
R=[
 (r'\b(?:un)?til failure\b|\bto failure\b','until you cannot do another repetition'),(r'\bcalf\b(?! (?:muscle|raise|machine|press|stretch|block))','calf muscle'),(r'\b(?:are|is) locked out\b','are fully extended'),(r'\blocked out\b','fully extended'),
 (r'\bcrunching\b','bending'),(r'\bcrunch over your torso\b','bend your torso'),(r'\bsmith machine\b','Smith machine'),(r'\bthe bell\b','the kettlebell'),(r'\bstationary\b(?! (?:bike|bicycle|cycle))','still'),(r'\bshoulder[- ]width apart\b','apart at shoulder width'),
 (r'\b([Cc]lean|[Bb]egin to clean) the log\b','lift the log'),(r'\bthe log\b','the wooden log'),(r'\b[Bb]race your abdominals\b','tighten your abdominal muscles'),
 (r'\b[Ll]ay (?=(?:down |back |face |flat |on |supine|prone|sideways))','lie '),(r'\b[Ss]eat yourself on\b','sit down on'),(r'\b[Ss]eat on\b','sit on'),(r'\bBeing by\b','Begin by'),
 (r'\b[Tt]his drill\b','this exercise'),(r'\bdrills?\b','exercise'),(r'\b(?:while|as) you (inhal|exhal)e\b',r'while \1ing'),(r'\b[Aa]s you breathe (in|out)\b',lambda m:'while '+{'in':'inhaling','out':'exhaling'}[m[1]]),
 (r'\bcool ?down\b','cool-down'),(r'\b[Hh]old the stretch\b','hold this position'),(r'\bjerk\b(?! (?:the|your))','push jerk'),(r'\blead (leg|foot|arm)\b',r'front \1'),(r'\bankle cuffs?\b','ankle strap'),(r'\bwrist wraps\b','wrist straps'),
 (r'\b[Cc]hoke the bands\b','shorten the bands'),(r'\bpads?\b(?= (?:with|against|of|and|provided)|[.,])','cushion'),(r'\ba 150 lb person\b','a person weighing 68 kg'),(r'\bA 150 lb person\b','A person weighing 68 kg'),(r'\btwo feet\b(?= (?:away|from|behind|in front))','60 cm'),(r'\b[Aa] few feet\b','about one meter'),(r'\ba couple of feet\b','about 60 cm'),
 (r'\b[Cc]lean (the|two|one|a|your)\b(?= (?:kettlebells?|dumbbells?|barbell|bar|log|weight|other|alternate))',r'lift \1'),(r'\bbegin to clean the\b','begin to lift the'),(r'\bclean and press (it|the \w+)\b',r'lift and press \1'),
 (r'\b[Bb]utt\b(?! kick)','buttocks'),(r'\bupper arms\b','upper arms'),(r'\b[Dd]rive through (the|your) heels\b',r'push through \1 heels'),(r'\bdriving through (the|your) heels\b',r'pushing through \1 heels'),(r'\b[Dd]rive (?=(?:your|the|one|a|up))','push '),
 (r'\bthe lift\b(?=[.,])','the movement'),(r'\breverse curl\b','reverse biceps curl'),(r'\b[Cc]rank out\b','perform'),(r'\b[Cc]ontinue curling the weight\b','continue raising the weight'),(r'\b[Cc]ontinue the curl\b','continue the movement'),(r'\bcurl the\b','raise the'),
 (r'\bsupine(?:ly)?\b','on your back'),(r'\bprone\b','on your stomach'),(r'\bstaggered stance\b','stance with one foot in front of the other'),(r'\bfoam roll(?:er)?\b','massage roller'),(r'\bSMR\b','massage'),(r'\bpreacher bench\b','curl bench'),
 (r'\b[Gg]rab onto\b','hold'),(r'\b[Gg]rab\b','grasp'),(r'\bhip width\b','the width of your hips'),(r'\bthroughout the (?:movement|exercise)\b','during the whole movement'),
 (r'\bas your breathe (in|out)\b',r'as you breathe \1'),(r'\b[Bb]reath(e?) out\b(?: of)?','exhale'),(r'\b[Bb]reath(e?) in\b','inhale'),(r'\bbreathing out\b','exhaling'),(r'\bbreathing in\b','inhaling'),
 (r'\bcalves\b','calf muscles'),(r'\b[Ll]ats\b','back muscles'),(r'\bpecs\b','chest muscles'),(r'\bglutes\b','buttock muscles'),(r'\bquads\b','front thigh muscles'),(r'\bhamstrings?\b(?! (?:stretch|curl))','back thigh muscles'),(r'\babs\b','abdominal muscles'),(r'\b[Tt]raps\b','upper back muscles'),(r'\bdelts\b','shoulder muscles'),
 (r'\b(?:lock|locking) out (your|the) (knees|elbows)',r'fully straighten \1 \2'),(r'\b(?:the )?lock-?out\b','full extension'),
 (r'\bpower rack\b','squat rack'),(r'\b[Rr]ack the (?:bar|barbell|weight)\b','put the barbell back on the rack'),(r'\b[Uu]nrack the (?:bar|barbell|weight)\b','lift the barbell off the rack'),
 (r'\b(?:[Aa]n? )?(?:overhand|pronated)(?: \([^)]*\))? grip\b(?: \((?:palms|a)[^)]*\))?','a grip with your palms facing down'),(r'\b(?:[Aa]n? )?(?:underhand|supinated|reverse)(?: \([^)]*\))? grip\b(?: \((?:palms|a)[^)]*\))?','a grip with your palms facing up'),(r'\ba (wide|close|medium|narrow|shoulder width),? a grip','a \\1 grip'),
 (r'\bpalms-?down\b','palms facing down'),(r'\bpalms-?up\b','palms facing up'),
 (r'\bone rep\b','one repetition'),(r'\breps\b','repetitions'),(r'\brep\b','repetition'),(r'\bspotter\b','training partner'),
 (r'\b(?:[Ee]-?[Zz]|EZ)[- ]?(?:curl )?[- ]?bar\b','EZ barbell'),(r'\bcurl bar\b(?= (?:back|at|with|to))','EZ barbell'),
 (r'\b[Cc]url (?:the )?(bar|barbell|dumbbells?|weights?|EZ barbell)\b',r'raise the \1'),(r'\b(?:execute|perform) the curl\b','perform the movement'),
 (r'\b[Cc]runch your (upper torso|upper body|torso|body)\b',r'curl your \1 forward'),(r'\bcrunch position\b','curled-up position'),(r'\bcrunch(?:ing)? (?:up|forward)\b','curl up'),
 (r'\b([Ss])queez(e|es|ing)\b(?! (?:your |the )?(?:shoulder blades|plate|handles?|ball|gripper|pad|grip|weight|together|dumbbell))',lambda m:{'e':'tighten','es':'tightens','ing':'tightening'}[m[2]]),
 (r'\b[Rr]ow the (bar|barbell|dumbbells?|weight)\b',r'pull the \1'),
 (r'\b(?:weighted |weight )?plate\b(?! ?form)(?! of the)','weight disc'),(r'\b(?:weighted |weight )?plates\b','weight discs'),(r'\bfoot weight disc\b','foot platform'),
 (r'\b[Aa]s you lunge\b','As you step into the lunge'),(r'\b[Pp]ause\b(?= (?:at|for|briefly|in))','stop'),(r'\bpulley machine\b','cable machine'),
]
R=[(re.compile(a),b) for a,b in R]
NOBAR=re.compile(r'cable|pulley|pull-?down|pull-?up|chin|dip|attachment|machine|parallel|bar over|bars\b|handle',re.I)
def simplify(s):
    if not NOBAR.search(s): s=re.sub(r'\b(the|The|a|A|your|this|loaded|empty) bar\b',r'\1 barbell',s)
    for a,b in R: s=a.sub(b,s)
    s=re.sub(r'\s+',' ',s).strip()
    return s[:1].upper()+s[1:]
