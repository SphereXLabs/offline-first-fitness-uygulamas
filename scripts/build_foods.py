"""Besin veritabanını üretir: assets/data/foods.json

Değerler USDA FoodData Central'dan (CC0) gelir; hiçbiri elle yazılmaz.
Kaynak tablo: huggingface.co/datasets/omid5/usda-fdc-foods-cleaned (data.parquet)
Türk yemekleri aşağıdaki tariflerden hesaplanır ve "est" (tahmini) olarak işaretlenir.
Birim ağırlıkları (adet, dilim, kase…) ortalama ev ölçüleridir.

Kullanım: python3 scripts/build_foods.py data.parquet
"""
import json, math, os, sys
import pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
df = pd.read_parquet(sys.argv[1])
df = df[df.data_type != 'branded_food'].set_index('fdc_id')
P, C, F, FB = 'Protein', 'Carbohydrate, by difference', 'Total lipid (fat)', 'Fiber, total dietary'
z = lambda v: 0.0 if v is None or (isinstance(v, float) and math.isnan(v)) else float(v)

def usda(i, alcohol=False):
    r = df.loc[str(i)]
    p, c, f, fb, e = z(r[P]), z(r[C]), z(r[F]), z(r[FB]), z(r['Energy'])
    est = 4 * p + 4 * c + 9 * f
    # Kaynak tabloda "Energy" sütunu kcal ile kJ'yi karıştırıyor; makrolardan ayırt edilir.
    if e and est > 3:
        kcal = e / 4.184 if abs(math.log(e / 4.184 / est)) < abs(math.log(e / est)) else e
    else:
        kcal = est if not e else e
    if alcohol: kcal = e  # alkolün enerjisi makrolardan hesaplanamaz
    return dict(kcal=kcal, p=p, c=c, f=f, fb=fb, name=r.food_item, est=est)

ALC = {'beer', 'red_wine', 'raki'}
# id, tr, en, diğer adlar, fdc_id, birimler (g). "por" = porsiyon (birim yazılmazsa kullanılır)
B = """
chicken_breast|Tavuk göğsü (pişmiş)|Chicken breast (cooked)|tavuk göğüs,tavuk gogsu,tavuk göğüsü,ızgara tavuk,haşlanmış tavuk,tavuk bonfile,tavuk fileto,grilled chicken,chicken fillet,tavuk|171477|por150 pc170
chicken_breast_raw|Tavuk göğsü (çiğ)|Chicken breast (raw)|çiğ tavuk göğsü,çiğ tavuk,raw chicken|171077|por200 pc200
chicken_thigh|Tavuk but (derisiz, pişmiş)|Chicken thigh (skinless, cooked)|tavuk but,tavuk pirzola,but|172388|por150 pc80
chicken_drumstick|Tavuk baget (pişmiş)|Chicken drumstick (cooked)|baget tavuk,tavuk baget|172376|por100 pc50
chicken_wing|Tavuk kanat (pişmiş)|Chicken wings (cooked)|kanat,tavuk kanadı,wings|173630|por150 pc35
turkey_breast|Hindi göğsü (pişmiş)|Turkey breast (cooked)|hindi,hindi göğüs,hindi fileto,turkey|171496|por150
turkey_deli|Hindi füme|Smoked turkey slices|füme hindi,hindi jambon,turkey ham|172941|por40 sl15
beef_ground|Dana kıyma (yağsız, pişmiş)|Lean ground beef (cooked)|kıyma,dana kıyma,yağsız kıyma,minced beef,ground beef|171794|por120 tb15
beef_ground_80|Dana kıyma (orta yağlı, pişmiş)|Ground beef 80/20 (cooked)|orta yağlı kıyma,yağlı kıyma|171799|por120 tb15
beef_ground_raw|Dana kıyma (çiğ)|Ground beef (raw)|çiğ kıyma|2514744|por150
beef_steak|Dana biftek (ızgara)|Beef steak (grilled)|biftek,bonfile,antrikot,dana bonfile,steak,dana eti,kırmızı et|174694|por150 pc180
beef_stew|Dana kuşbaşı (pişmiş)|Beef cubes (cooked)|kuşbaşı,dana kuşbaşı,haşlama et,et haşlama|171204|por120
beef_stew_raw|Dana kuşbaşı (çiğ)|Beef cubes (raw)|çiğ kuşbaşı,çiğ dana eti|170810|por150
lamb_leg|Kuzu but (pişmiş)|Leg of lamb (roasted)|kuzu but,kuzu eti,kuzu tandır,kuzu,lamb|172548|por150
lamb_loin|Kuzu pirzola (yağsız, ızgara)|Lamb chops (lean, grilled)|kuzu pirzola,pirzola,lamb chop|172492|por150 pc50
lamb_ground|Kuzu kıyma (pişmiş)|Ground lamb (cooked)|kuzu kıyma|172544|por120
liver|Dana ciğer (tava)|Beef liver (pan-fried)|ciğer,karaciğer,arnavut ciğeri,liver|168627|por120
sausage_beef|Sucuk / dana sosis (pişmiş)|Beef sausage (cooked)|sucuk,sosis,sausage|174618|por50 sl8 pc45
salami|Dana salam|Beef salami|salam|172935|por40 sl12
pastrami|Pastırma|Pastrami|pastırma|172959|por40 sl10
salmon|Somon (pişmiş)|Salmon (cooked)|somon balığı,ızgara somon,somon|175168|por150 pc170
tuna|Ton balığı (suda, süzülmüş)|Tuna in water (drained)|ton balığı,ton,konserve ton balığı,tuna|175158|por80 can120
sea_bass|Levrek (pişmiş)|Sea bass (cooked)|levrek,çipura,çupra,sea bass,balık,fish,ızgara balık|173694|por170 pc200
trout|Alabalık (pişmiş)|Trout (cooked)|alabalık,trout|173718|por170 pc200
mackerel|Uskumru (pişmiş)|Mackerel (cooked)|uskumru,palamut,istavrit,mackerel|175120|por150 pc120
sardine|Sardalya (konserve)|Sardines (canned)|sardalya,sardalye,sardines|175139|por80 pc12
cod|Mezgit / morina (pişmiş)|Cod (cooked)|mezgit,morina,cod|171956|por150
anchovy_raw|Hamsi (çiğ)|Anchovy (raw)|çiğ hamsi|174182|por150 pc12
shrimp|Karides (pişmiş)|Shrimp (cooked)|karides,shrimp,prawns|171971|por120 pc8
egg|Yumurta (haşlanmış)|Egg (boiled)|yumurta,haşlanmış yumurta,haslanmis yumurta,boiled egg,egg|173424|por50 pc50
egg_fried|Yumurta (sahanda)|Egg (fried)|sahanda yumurta,yağda yumurta,fried egg|173423|por100 pc50
egg_scrambled|Çırpılmış yumurta|Scrambled eggs|scrambled egg,scrambled eggs|172187|por120 pc60
omelette|Omlet|Omelette|sade omlet,omelet|172185|por120 pc120
egg_white|Yumurta akı|Egg white|yumurta beyazı,yumurtanın akı,egg whites|172183|por33 pc33
egg_yolk|Yumurta sarısı|Egg yolk|yumurtanın sarısı|172184|por17 pc17
milk_whole|Süt (tam yağlı)|Whole milk|süt,tam yağlı süt,milk|172217|por200 gl200 cup240
milk_semi|Süt (yarım yağlı)|Semi-skimmed milk|yarım yağlı süt,yağı azaltılmış süt|172205|por200 gl200 cup240
milk_skim|Süt (yağsız)|Skimmed milk|yağsız süt,light süt|173432|por200 gl200 cup240
yogurt|Yoğurt (tam yağlı)|Yogurt (whole milk)|yoğurt,ev yoğurdu,kaymaklı yoğurt,yogurt,natural yogurt|2259793|por200 bw200 tb20 gl200
yogurt_low|Yoğurt (az yağlı)|Yogurt (low fat)|light yoğurt,az yağlı yoğurt,yarım yağlı yoğurt|170886|por200 bw200 tb20 gl200
yogurt_strained|Süzme yoğurt|Greek yogurt|süzme yoğurt,yunan yoğurdu,protein yoğurt,greek yogurt|2259794|por200 bw200 tb25
yogurt_strained0|Süzme yoğurt (yağsız)|Greek yogurt (non-fat)|yağsız süzme yoğurt,fat free greek yogurt|170894|por200 bw200 tb25
kefir|Kefir|Kefir|sade kefir|170904|por200 gl200
white_cheese|Beyaz peynir|Feta / white cheese|peynir,ezine peyniri,feta,feta peyniri,cheese|173420|por30 sl30 pc30
kasar|Kaşar peyniri|Kashar / gouda cheese|kaşar,taze kaşar,eski kaşar,gouda|171241|por30 sl20
cheddar|Çedar peyniri|Cheddar cheese|cheddar|328637|por30 sl20
mozzarella|Mozzarella|Mozzarella|mozarella|170845|por30 sl25
curd_cheese|Lor peyniri|Curd cheese (low-fat cottage)|lor,az yağlı lor,çökelek,cottage cheese|172182|por100 tb20 bw150
goat_cheese|Keçi peyniri|Goat cheese|goat cheese|173435|por30 sl30
parmesan|Parmesan|Parmesan|parmesan peyniri|170848|por15 tb5
cream_cheese|Krem peynir|Cream cheese|labne,sürme peynir|2346385|por30 tb15
butter|Tereyağı|Butter|tereyağ,butter|173410|por10 tb14 ts5
olive_oil|Zeytinyağı|Olive oil|zeytin yağı,olive oil|171413|por10 tb14 ts5
sunflower_oil|Ayçiçek yağı|Sunflower oil|sıvı yağ,ayçiçek yağı,vegetable oil|171025|por10 tb14 ts5
rice|Beyaz pirinç (pişmiş, sade)|White rice (cooked)|pirinç,haşlanmış pirinç,haşlama pirinç,basmati,basmati pirinç,jasmine pirinç,rice|168930|por150 bw160 tb25 gl160 cup160
rice_raw|Pirinç (çiğ)|White rice (raw)|çiğ pirinç,kuru pirinç,uncooked rice|168881|por60 gl180 tb13 cup190
rice_brown|Esmer pirinç (pişmiş)|Brown rice (cooked)|esmer pirinç,tam tahıllı pirinç,brown rice|168875|por150 bw160 tb25 cup160
bulgur|Bulgur (pişmiş, sade)|Bulgur (cooked)|bulgur,haşlanmış bulgur|170287|por150 bw160 tb25
bulgur_raw|Bulgur (çiğ)|Bulgur (raw)|çiğ bulgur,kuru bulgur|170688|por60 gl170 tb12
pasta|Makarna (pişmiş, sade)|Pasta (cooked)|makarna,spagetti,haşlanmış makarna,spaghetti,erişte,pasta|169737|por180 bw180 pl220
pasta_ww|Tam buğday makarna (pişmiş)|Whole-wheat pasta (cooked)|kepekli makarna,tam buğday makarna,tam buğdaylı makarna|168910|por180 bw180
oats|Yulaf ezmesi (kuru)|Rolled oats (dry)|yulaf,yulaf ezmesi,oat,oats,oatmeal|173904|por40 tb10 bw80 gl90 cup85
granola|Granola|Granola|müsli,muesli|171646|por50 tb12 bw80
cornflakes|Mısır gevreği|Corn flakes|kahvaltılık gevrek,cornflakes,cereal|174648|por30 bw30
quinoa|Kinoa (pişmiş)|Quinoa (cooked)|kinoa|168917|por150 bw160
couscous|Kuskus (pişmiş)|Couscous (cooked)|kuskus|169700|por150 bw160
bread|Beyaz ekmek|White bread|ekmek,somun ekmek,bread|174924|por25 sl25 pc250
bread_ww|Tam buğday ekmeği|Whole-wheat bread|tam buğday ekmek,tam buğday ekmeği,tam buğdaylı ekmek,esmer ekmek,kepek ekmeği,kepekli ekmek,wholemeal bread|172688|por25 sl25
bread_rye|Çavdar ekmeği|Rye bread|çavdar ekmek,çavdarlı ekmek|172684|por25 sl25
bread_french|Baget / bazlama|French bread|bazlama,baget,baget ekmek|172675|por60 sl30 pc120
pita|Pide / lavaş|Pita bread|pide ekmeği,lavaş,tırnaklı pide,pita|174915|por60 pc60 sl30
tortilla|Tortilla|Tortilla|dürüm lavaşı|175036|por30 pc30
potato|Patates (haşlanmış)|Potato (boiled)|patates,haşlanmış patates,potatoes|170438|por150 pc150
potato_baked|Patates (fırın)|Potato (baked)|fırın patates,közlenmiş patates,baked potato|170434|por150 pc150
potato_mashed|Patates püresi|Mashed potatoes|püre|168555|por200 tb30
fries|Patates kızartması|French fries|kızarmış patates,patates kızartma,cips patates,fries|170698|por120
sweet_potato|Tatlı patates (fırın)|Sweet potato (baked)|tatlı patates|168483|por150 pc130
corn|Mısır (haşlanmış)|Sweet corn (boiled)|mısır,süt mısır,corn|168525|por90 pc100 tb15
lentils|Yeşil mercimek (haşlanmış)|Lentils (cooked)|mercimek,yeşil mercimek|172421|por150 bw180 tb20
chickpeas|Nohut (haşlanmış)|Chickpeas (cooked)|nohut,haşlanmış nohut|173757|por150 bw160 tb20
beans_white|Beyaz fasulye (haşlanmış)|White beans (cooked)|haşlanmış fasulye,beyaz fasulye|175203|por150 bw170 tb20
beans_kidney|Barbunya / Meksika fasulyesi (haşlanmış)|Kidney beans (cooked)|meksika fasulyesi,barbunya,kidney beans|175194|por150 bw170 tb20
black_beans|Siyah fasulye (haşlanmış)|Black beans (cooked)|siyah fasulye|173735|por150 bw170
peas|Bezelye (pişmiş)|Green peas (cooked)|bezelye|170420|por100 bw160 tb15
tofu|Tofu|Tofu|soya peyniri|172475|por100
hummus|Humus|Hummus|humus|172454|por60 tb15
tomato|Domates|Tomato|domates,cherry domates|170457|por120 pc120 sl20
cucumber|Salatalık|Cucumber|hıyar,salatalık|2346406|por120 pc120 sl7
pepper|Biber (yeşil)|Green pepper|biber,yeşil biber,sivri biber,kapya biber|170427|por75 pc75
onion|Soğan|Onion|soğan,kuru soğan|170000|por80 pc110 tb10
garlic|Sarımsak|Garlic|sarımsak|1104647|por4 pc4
carrot|Havuç|Carrot|havuç|170393|por80 pc70 tb10
lettuce|Marul / göbek|Lettuce|marul,göbek salata,kıvırcık|746769|por60 lf15 bw50
arugula|Roka|Arugula|roka,rocket|169387|por40 bw30
cabbage|Lahana (çiğ)|Cabbage (raw)|lahana,beyaz lahana,mor lahana|169975|por90
broccoli|Brokoli (haşlanmış)|Broccoli (cooked)|brokoli|169967|por150 bw150
cauliflower|Karnabahar (haşlanmış)|Cauliflower (cooked)|karnabahar|170397|por150 bw130
spinach|Ispanak (çiğ)|Spinach (raw)|ıspanak,baby ıspanak|168462|por80
zucchini|Kabak (haşlanmış)|Zucchini (cooked)|kabak,sakız kabağı|169292|por150 pc200
eggplant|Patlıcan (pişmiş)|Eggplant (cooked)|patlıcan,közlenmiş patlıcan,aubergine|169229|por150 pc200
mushroom|Mantar|Mushrooms|mantar,kültür mantarı|169251|por100 pc18
beet|Pancar (haşlanmış)|Beetroot (cooked)|pancar|169146|por100
radish|Turp|Radish|turp|169276|por50
leek|Pırasa (çiğ)|Leek (raw)|çiğ pırasa|169246|por100
asparagus|Kuşkonmaz (pişmiş)|Asparagus (cooked)|kuşkonmaz|168390|por100 pc15
green_beans|Yeşil fasulye (haşlanmış)|Green beans (boiled)|haşlanmış yeşil fasulye|169141|por125
celeriac|Kereviz (pişmiş)|Celeriac (cooked)|kereviz|169987|por150
parsley|Maydanoz|Parsley|maydanoz|170416|por10 tb4
pickles|Turşu|Pickles|turşu,salatalık turşusu|169379|por50 pc35
olives|Siyah zeytin|Black olives|zeytin,siyah zeytin|169094|por20 pc4 tb15
olives_green|Yeşil zeytin|Green olives|yeşil zeytin|169096|por20 pc4 tb15
apple|Elma|Apple|elma,yeşil elma|171688|por180 pc180
banana|Muz|Banana|muz|173944|por118 pc118
orange|Portakal|Orange|portakal|169097|por150 pc150
mandarin|Mandalina|Mandarin|mandalina|169105|por80 pc80
strawberry|Çilek|Strawberries|çilek,strawberry|2346409|por150 pc14 bw150
blueberry|Yaban mersini|Blueberries|yaban mersini,blueberry|2346411|por75 bw145 tb10
raspberry|Ahududu|Raspberries|ahududu,frambuaz|2346410|por75 bw120
grapes|Üzüm|Grapes|üzüm|174683|por120 pc5 bw150
watermelon|Karpuz|Watermelon|karpuz|167765|por280 sl280
melon|Kavun|Melon (cantaloupe)|kavun|746770|por200 sl160
peach|Şeftali|Peach|şeftali,nektarin|169928|por150 pc150
pear|Armut|Pear|armut|169118|por175 pc175
apricot|Kayısı|Apricot|kayısı|171697|por105 pc35
apricot_dried|Kuru kayısı|Dried apricots|kuru kayısı,gün kurusu|173941|por30 pc8
plum|Erik|Plum|erik|169949|por100 pc35
prune|Kuru erik|Prunes|kuru erik|168162|por30 pc9
cherry|Kiraz|Cherries|kiraz|171719|por130 pc8 bw140
fig|İncir|Fig|incir|173021|por50 pc50
fig_dried|Kuru incir|Dried fig|kuru incir|746768|por40 pc20
pomegranate|Nar|Pomegranate|nar|169134|por140 pc200 bw140
kiwi|Kivi|Kiwi|kivi|168153|por75 pc75
pineapple|Ananas|Pineapple|ananas|169124|por165 sl80
avocado|Avokado|Avocado|avokado|171706|por70 pc140
mango|Mango|Mango|mango|169910|por165 pc200
grapefruit|Greyfurt|Grapefruit|greyfurt|174673|por200 pc250
lemon|Limon|Lemon|limon|167746|por15 pc80
date|Hurma|Dates|hurma,kudüs hurması,medjool|168191|por24 pc24
raisins|Kuru üzüm|Raisins|kuru üzüm|168164|por30 tb10 hf30
quince|Ayva|Quince|ayva|168163|por150 pc200
walnut|Ceviz|Walnuts|ceviz,ceviz içi|170187|por30 pc4 hf30
almond|Badem|Almonds|badem,çiğ badem|170567|por30 pc1.2 hf30
hazelnut|Fındık|Hazelnuts|fındık|170581|por30 pc1.2 hf30
pistachio|Antep fıstığı|Pistachios|şam fıstığı,antep fıstığı|170185|por30 pc0.7 hf30
cashew|Kaju|Cashews|kaju|170571|por30 pc1.6 hf30
peanut|Yer fıstığı|Peanuts|fıstık,yer fıstığı|172430|por30 pc1 hf30
peanut_butter|Fıstık ezmesi|Peanut butter|fıstık ezmesi,peanut butter|324860|por16 tb16 ts6
sunflower_seeds|Ay çekirdeği içi|Sunflower seeds|çekirdek,ay çekirdeği|170562|por30 tb9 hf30
pumpkin_seeds|Kabak çekirdeği içi|Pumpkin seeds|kabak çekirdeği|170556|por30 tb9 hf30
chia|Chia tohumu|Chia seeds|chia|170554|por12 tb12 ts4
flax|Keten tohumu|Flaxseed|keten tohumu|169414|por10 tb10 ts3
sesame|Susam|Sesame seeds|susam|170150|por9 tb9 ts3
tahini|Tahin|Tahini|tahin|170189|por15 tb15 ts5
molasses|Pekmez|Molasses|pekmez,üzüm pekmezi|168820|por20 tb20 ts7
honey|Bal|Honey|bal|169640|por21 tb21 ts7
jam|Reçel|Jam|reçel,marmelat|169641|por20 tb20 ts7
sugar|Toz şeker|Sugar|şeker,toz şeker,küp şeker|746784|por5 tb12 ts4 pc3
choc_spread|Kakaolu fındık kreması|Chocolate hazelnut spread|nutella,çikolatalı fındık kreması,sürülebilir çikolata|168000|por20 tb19 ts7
dark_choc|Bitter çikolata|Dark chocolate|bitter,bitter çikolata|170273|por20 pc5
milk_choc|Sütlü çikolata|Milk chocolate|çikolata,sütlü çikolata,chocolate|167587|por25 pc5
ice_cream|Dondurma (çikolatalı)|Ice cream|dondurma|168809|por100 sc55
doughnut|Donut|Doughnut|donut|174992|por60 pc60
croissant|Kruvasan|Croissant|kruvasan|174987|por57 pc57
cheesecake|Cheesecake|Cheesecake|çizkek,limonlu cheesecake|172711|por110 sl110
choc_cake|Çikolatalı kek|Chocolate cake|çikolatalı pasta,yaş pasta,pasta dilimi,kek,browni,brownie|172697|por95 sl95
pancake|Pankek|Pancakes|pankek,krep|175009|por115 pc38
waffle|Waffle|Waffle|vafıl|175039|por75 pc75
cookie|Çikolatalı kurabiye|Chocolate chip cookies|kurabiye,cookie|174954|por30 pc15
halva|Tahin helvası|Halva|helva|167996|por30 sl30
chips|Patates cipsi|Potato chips|cips|169677|por30 hf20
popcorn|Patlamış mısır|Popcorn|popkorn|167959|por20 bw10
cracker|Tuzlu kraker|Crackers|kraker,grissini|172746|por20 pc3
pizza|Pizza (peynirli)|Pizza (cheese)|pizza,karışık pizza|173294|por200 sl100
hamburger|Hamburger|Hamburger|burger|170710|por200 pc200
cheeseburger|Çizburger|Cheeseburger|çizburger|170294|por200 pc200
nuggets|Tavuk nugget|Chicken nuggets|nugget,nuget|170795|por100 pc17
fried_chicken|Çıtır tavuk|Fried chicken|tavuk kızartma,pane tavuk,şinitzel,tavuk şinitzel|170718|por150 pc80
lasagna|Lazanya|Lasagna|lazanya|169850|por300 sl300
spaghetti_meat|Kıymalı makarna|Spaghetti bolognese|bolonez makarna,kıymalı makarna,bolonez|167680|por300 pl300
mac_cheese|Peynirli makarna|Macaroni and cheese|fırın makarna,peynirli makarna|173342|por250
mayonnaise|Mayonez|Mayonnaise|mayonez|171009|por15 tb14 ts5
ketchup|Ketçap|Ketchup|ketçap|168556|por15 tb15 ts5
mustard|Hardal|Mustard|hardal|172234|por10 tb15 ts5
soy_sauce|Soya sosu|Soy sauce|soya sosu|174277|por15 tb16 ts5
tomato_paste|Domates salçası|Tomato paste|salça|170459|por15 tb16 ts5
cream|Krema|Cream|sıvı krema|170859|por15 tb15
sour_cream|Ekşi krema|Sour cream|ekşi krema|171257|por15 tb15
flour|Un|Flour|buğday unu|168936|por30 tb8 gl110 cup120
cocoa|Kakao|Cocoa powder|kakao|169593|por5 tb6 ts2
whey|Whey protein tozu|Whey protein powder|whey,protein tozu,whey protein,protein shake|173180|por30 sc30
coffee|Filtre kahve (sade)|Black coffee|kahve,americano,filtre kahve,sade kahve,coffee|171890|por240 gl200 cup240
espresso|Espresso / Türk kahvesi (sade)|Espresso|türk kahvesi|171891|por60 cup60
tea|Çay (şekersiz)|Tea (unsweetened)|çay,siyah çay,yeşil çay|173227|por120 gl120 cup200
cola|Kola|Cola|coca cola,gazlı içecek|174852|por330 can330 gl200
orange_juice|Portakal suyu|Orange juice|meyve suyu,portakal suyu|169100|por200 gl200
energy_drink|Enerji içeceği|Energy drink|redbull,red bull|173210|por250 can250
soy_milk|Soya sütü|Soy milk|soya sütü|1999630|por200 gl200
almond_milk|Badem sütü|Almond milk|badem sütü|174832|por200 gl200
oat_milk|Yulaf sütü|Oat milk|yulaf sütü|2257046|por200 gl200
beer|Bira|Beer|bira|168746|por330 can330 gl330
red_wine|Kırmızı şarap|Red wine|şarap,kırmızı şarap|173190|por150 gl150
chestnut|Kestane (közlenmiş)|Roasted chestnuts|kestane|170190|por50 pc8
vermicelli_raw|Tel şehriye (çiğ)|Vermicelli (dry)|şehriye|169731|por20 tb10
broadbeans|Bakla (pişmiş)|Broad beans (cooked)|bakla,iç bakla|169328|por150
phyllo_raw|Yufka|Phyllo dough|yufka|172791|por100 pc150
okra|Bamya (haşlanmış)|Okra (boiled)|bamya|169261|por150
"""
UN = dict(por='portion', pc='piece', sl='slice', tb='tbsp', ts='tsp', gl='glass', bw='bowl', cup='cup', can='can', hf='handful', sc='scoop', lf='leaf', pl='plate')
import re
def units(s): return {UN[m[1]]: float(m[2]) if '.' in m[2] else int(m[2]) for m in re.finditer(r'([a-z]+)([\d.]+)', s)}
out, N = [], {}
for line in B.strip().splitlines():
    i, tr, en, al, fdc, u = line.split('|'); n = usda(int(fdc), i in ALC); N[i] = n
    if '-v' in sys.argv: print(f"{i:18} {n['kcal']:6.0f} est {n['est']:5.0f} P{n['p']:5.1f} C{n['c']:5.1f} F{n['f']:5.1f} | {tr} <- {n['name'][:80]}")
    if i not in ALC and n['est'] > 25: assert .5 < n['kcal'] / n['est'] < 1.25, (i, n)
    out.append(dict(id=i, tr=tr, en=en, al=al.split(','), n=[n['kcal'], n['p'], n['c'], n['f'], n['fb']], u=units(u), src=int(fdc)))

# Ev yemekleri: malzemeler (g), pişmiş toplam ağırlık (g), birimler
R = """
mercimek_corbasi|Mercimek çorbası|Red lentil soup|mercimek çorba,süzme mercimek,lentil soup,ezogelin çorbası,ezogelin|lentils_dry200 onion100 carrot70 sunflower_oil20 butter15 tomato_paste15 flour10|1600|por250 bw250
tavuk_corbasi|Tavuk çorbası|Chicken soup|tavuk suyu çorba,şehriyeli tavuk çorbası,chicken noodle soup|chicken_breast200 vermicelli_raw60 carrot70 butter20 flour15|1500|por250 bw250
yayla_corbasi|Yayla çorbası|Yogurt soup|yoğurt çorbası|yogurt500 rice_raw70 egg_yolk17 flour20 butter25|1500|por250 bw250
domates_corbasi|Domates çorbası|Tomato soup|domates çorba|tomato700 flour30 butter30 milk_whole200 kasar30|1300|por250 bw250
tarhana|Tarhana çorbası|Tarhana soup|tarhana|flour80 yogurt80 tomato_paste25 pepper30 onion30 butter25|1200|por250 bw250
pirinc_pilavi|Pirinç pilavı|Turkish rice pilaf|pilav,şehriyeli pilav,tereyağlı pilav,sade pilav,rice pilaf|rice_raw200 vermicelli_raw25 butter25 sunflower_oil10|620|por180 bw180 tb25 pl250
bulgur_pilavi|Bulgur pilavı|Bulgur pilaf|domatesli bulgur pilavı,bulgur pilaf|bulgur_raw200 onion80 tomato100 pepper40 tomato_paste15 olive_oil30|750|por180 bw180 tb25 pl250
kuru_fasulye|Kuru fasulye|Turkish white bean stew|etli kuru fasulye,kurufasulye|beans_white600 onion100 tomato_paste30 olive_oil40 beef_stew_raw120|1100|por250 bw250 pl300
nohut_yemegi|Nohut yemeği|Chickpea stew|etli nohut|chickpeas550 onion100 tomato_paste30 olive_oil40 beef_stew_raw120|1050|por250 bw250 pl300
yesil_mercimek_yemegi|Yeşil mercimek yemeği|Green lentil stew|mercimek yemeği|lentils500 onion100 tomato_paste25 olive_oil35 vermicelli_raw30|1000|por250 bw250
barbunya_pilaki|Barbunya pilaki|Kidney beans in olive oil|barbunya yemeği,zeytinyağlı barbunya|beans_kidney500 onion100 carrot80 tomato100 olive_oil60|850|por200 bw200
taze_fasulye|Zeytinyağlı taze fasulye|Green beans in olive oil|taze fasulye,yeşil fasulye,zeytinyağlı fasulye|green_beans600 onion120 tomato200 olive_oil60 sugar5|900|por200 bw200
imam_bayildi|İmambayıldı|Imam bayildi (stuffed eggplant)|imam bayıldı|eggplant600 onion250 tomato200 olive_oil90 garlic10|950|por230 pc230
karniyarik|Karnıyarık|Karniyarik (eggplant with meat)|patlıcan karnıyarık|eggplant600 beef_ground_80_200 onion120 tomato150 pepper60 sunflower_oil70 tomato_paste15|1000|por230 pc230
musakka|Patlıcan musakka|Moussaka|musakka|eggplant600 beef_ground_80_220 onion120 tomato200 pepper60 sunflower_oil70 tomato_paste20|1100|por250
menemen|Menemen|Menemen (eggs with tomato)|domatesli yumurta|eggs_raw200 tomato300 pepper100 olive_oil25|560|por250 pl280
cilbir|Çılbır|Turkish eggs (cilbir)|yoğurtlu yumurta|eggs_raw100 yogurt150 butter12|260|por260
sucuklu_yumurta|Sucuklu yumurta|Eggs with sucuk|sucuklu omlet|eggs_raw150 sausage_beef60 butter8|205|por205
kofte|Izgara köfte|Grilled meatballs|köfte,ızgara köfte,inegöl köfte,misket köfte,kasap köfte,meatballs|beef_ground_raw500 bread60 onion80 eggs_raw50|520|por120 pc30
cig_kofte|Çiğ köfte (etsiz)|Cig kofte (bulgur, meatless)|çiğköfte,çiğ köfte dürüm,etsiz çiğ köfte|bulgur_raw300 tomato_paste90 onion80 olive_oil40 molasses25 pepper50 parsley30|850|por120 pc25
icli_kofte|İçli köfte|Kibbeh|içli köfte|bulgur_raw250 beef_ground_80_200 onion150 walnut50 sunflower_oil50 flour40|850|por100 pc85
doner_tavuk|Tavuk döner|Chicken doner|tavuk döner|chicken_thigh450 yogurt50 sunflower_oil25|500|por100
doner_et|Et döner|Beef/lamb doner|döner,et döner,yaprak döner,doner,doner kebab|lamb_ground300 beef_steak250 onion30|540|por100
tavuk_doner_durum|Tavuk döner dürüm|Chicken doner wrap|dürüm,tavuk dürüm,tavuklu dürüm,wrap|chicken_thigh90 pita90 tomato30 lettuce20 sunflower_oil6|235|por235 pc235
et_doner_durum|Et döner dürüm|Doner wrap|et dürüm|lamb_ground55 beef_steak45 pita90 tomato30 onion20|235|por235 pc235
iskender|İskender|Iskender kebab|iskender kebap|lamb_ground75 beef_steak60 pita90 yogurt100 butter20 tomato_paste20 tomato60|420|por420 pl420
adana_kebap|Adana / Urfa kebap|Adana kebab|adana,urfa kebap,kebap,kebab,şiş köfte|lamb_ground500 pepper60|530|por150 pc150
tavuk_sis|Tavuk şiş|Chicken shish|tavuk şiş kebap|chicken_breast450 yogurt40 olive_oil25 tomato_paste10|500|por150 pc100
et_sis|Kuzu / dana şiş|Lamb or beef shish|şiş kebap,kuzu şiş,dana şiş,çöp şiş|lamb_leg450 olive_oil20|470|por150 pc100
tavuk_sote|Tavuk sote|Chicken saute|et sote,sote|chicken_breast400 pepper150 onion120 tomato200 sunflower_oil35|820|por220
mantar_sote|Mantar sote|Sauteed mushrooms|sote mantar|mushroom500 onion100 pepper80 olive_oil30|480|por150
manti|Mantı (yoğurtlu)|Manti (Turkish ravioli)|mantı,yoğurtlu mantı|flour300 eggs_raw50 beef_ground_raw200 onion80 yogurt400 butter40 tomato_paste15|1350|por300 bw300 pl300
lahmacun|Lahmacun|Lahmacun|fındık lahmacun|flour75 beef_ground_80_30 tomato25 onion20 pepper15 sunflower_oil4|145|por145 pc145
pide_kiymali|Kıymalı pide|Pide with ground meat|kıymalı pide,pide,karadeniz pidesi|flour130 beef_ground_80_80 onion30 tomato30 pepper20 butter10|290|por290 pc290 sl50
pide_kasarli|Kaşarlı pide|Cheese pide|peynirli pide,kaşarlı pide|flour130 kasar80 butter10 eggs_raw25|250|por250 pc250 sl45
borek|Su böreği / peynirli börek|Cheese borek|börek,su böreği,peynirli börek,kol böreği,sigara böreği,borek|phyllo_raw500 white_cheese250 eggs_raw100 milk_whole150 butter80|1000|por150 sl150 pc30
gozleme|Gözleme (peynirli)|Gozleme|peynirli gözleme,ıspanaklı gözleme|flour90 white_cheese50 parsley5 butter10|170|por170 pc170
simit|Simit|Simit (Turkish bagel)|gevrek|flour68 sesame18 molasses6 sunflower_oil3|100|por100 pc100
pogaca|Poğaça (peynirli)|Pogaca (cheese bun)|poğaça,açma|flour300 yogurt70 butter70 sunflower_oil40 white_cheese120 eggs_raw50|620|por70 pc70
yaprak_sarma|Zeytinyağlı yaprak sarma|Stuffed vine leaves|sarma,yaprak sarması,dolma,biber dolması,zeytinyağlı dolma,dolmades|rice_raw200 onion250 olive_oil100 spinach200 tomato80|1050|por150 pc20
etli_dolma|Etli dolma|Stuffed vegetables with meat|etli biber dolması,kabak dolması,etli sarma,lahana sarması|rice_raw120 beef_ground_raw300 onion120 pepper500 tomato_paste25 olive_oil25|1300|por250 pc125
ispanak_yemegi|Ispanak yemeği|Spinach stew|ıspanak yemeği|spinach700 onion100 rice_raw30 olive_oil40 tomato_paste15|750|por220 bw220
pirasa_yemegi|Zeytinyağlı pırasa|Leeks in olive oil|pırasa,pırasa yemeği|leek700 carrot120 rice_raw30 olive_oil60|950|por220
turlu|Türlü|Mixed vegetable stew|sebze yemeği,türlü yemeği,sebze sote|eggplant250 zucchini250 potato250 pepper100 tomato200 onion100 olive_oil60|1050|por250 bw250
bezelye_yemegi|Bezelye yemeği|Pea stew|etli bezelye|peas500 carrot100 potato150 onion100 olive_oil40 tomato_paste15|1000|por220 bw220
patates_yemegi|Patates yemeği|Potato stew|sulu patates|potato700 onion100 olive_oil40 tomato_paste20 beef_ground_80_100|1100|por250 bw250
guvec|Et güveç / tas kebabı|Beef stew|tas kebabı,güveç,et yemeği,orman kebabı,etli sebze|beef_stew_raw500 potato300 carrot120 onion150 tomato_paste25 sunflower_oil30 peas80|1250|por270 bw270
hunkar_begendi|Hünkar beğendi|Hunkar begendi|hünkarbeğendi|beef_stew_raw400 eggplant500 milk_whole250 butter50 flour30 kasar50 tomato_paste15|1150|por300
hamsi_tava|Hamsi tava|Fried anchovies|hamsi,kızarmış hamsi,balık tava|anchovy_raw500 flour60 sunflower_oil50|480|por150 pc10
balik_ekmek|Balık ekmek|Fish sandwich|balık ekmek|mackerel110 bread_french120 onion30 lettuce20|280|por280 pc280
coban_salata|Çoban salata|Shepherd's salad|çoban salatası,domates salatalık salatası|tomato250 cucumber200 onion50 pepper50 parsley10 olive_oil20 lemon15|590|por200 bw200
mevsim_salata|Mevsim salatası (yağlı)|Green salad with oil|salata,yeşil salata,mevsim salata,karışık salata,salad,green salad|lettuce150 tomato120 cucumber100 carrot50 olive_oil15 lemon15|450|por200 bw200
sezar_salata|Tavuklu Sezar salata|Chicken Caesar salad|sezar salata,tavuklu salata,caesar salad|chicken_breast100 lettuce120 bread20 parmesan12 mayonnaise25|275|por275 pl275
ton_salata|Ton balıklı salata|Tuna salad|ton balıklı salata,ton salatası|tuna80 lettuce100 tomato80 cucumber60 corn40 olive_oil10|370|por370 pl370
greek_salad|Peynirli Akdeniz salatası|Greek salad|akdeniz salata,yunan salatası,peynirli salata|tomato150 cucumber100 white_cheese60 olives30 onion30 olive_oil15|380|por250 bw250
kisir|Kısır|Kisir (bulgur salad)|kısır,tabbule,tabule|bulgur_raw200 tomato_paste40 olive_oil50 parsley50 tomato150 onion60 lemon30|900|por180 bw180 tb20
patates_salatasi|Patates salatası|Potato salad|yumurtalı patates salatası|potato700 egg100 onion60 parsley20 olive_oil40|900|por200
rus_salatasi|Rus salatası|Russian salad|amerikan salatası|potato300 carrot120 peas120 pickles80 mayonnaise150|760|por120 tb25
cacik|Cacık|Cacik (yogurt & cucumber)|cacık,tzatziki|yogurt400 cucumber200 olive_oil10 garlic5|800|por200 bw200
haydari|Haydari|Haydari (yogurt dip)|haydari|yogurt_strained400 white_cheese50 olive_oil20 garlic8|480|por60 tb20
ayran|Ayran|Ayran|açık ayran|yogurt500|1000|por250 gl200 can200
baklava|Baklava|Baklava|fıstıklı baklava,cevizli baklava|phyllo_raw400 butter220 walnut300 sugar400|1450|por120 pc40 sl40
kunefe|Künefe|Kunefe|künefe,kadayıf,tel kadayıf|phyllo_raw250 butter120 mozzarella200 sugar200|850|por150 pc150
sutlac|Sütlaç|Rice pudding|fırın sütlaç,sütlaç,muhallebi,rice pudding|milk_whole1000 rice_raw80 sugar120|1100|por180 bw180
kazandibi|Puding / kazandibi|Milk pudding|puding,kazandibi,keşkül|milk_whole1000 sugar130 flour60 butter15|1080|por170
revani|Revani / irmik tatlısı|Semolina cake|revani,şambali,irmik helvası|flour250 eggs_raw150 sugar450 yogurt200 sunflower_oil100|1500|por110 sl110
lokma|Lokma / tulumba|Fried dough in syrup|tulumba,lokma tatlısı,halka tatlı|flour300 sugar350 sunflower_oil120|1000|por100 pc20
asure|Aşure|Ashure (Noah's pudding)|aşure|bulgur_raw150 chickpeas150 beans_white150 sugar200 raisins60 apricot_dried60 walnut50|1700|por200 bw200
turk_kahvaltisi|Kahvaltı tabağı|Turkish breakfast plate|serpme kahvaltı,kahvaltı,turkish breakfast|egg50 white_cheese40 olives20 tomato80 cucumber60 honey15 butter8 bread50|323|por323 pl323
tost_kasarli|Kaşarlı tost|Cheese toast|tost,kaşarlı tost,karışık tost,grilled cheese|bread60 kasar40 butter6|100|por100 pc100
sandvic|Tavuklu sandviç|Chicken sandwich|sandviç,sandwich,hindi fümeli sandviç|bread_ww60 chicken_breast60 lettuce15 tomato30 mayonnaise8|170|por170 pc170
kumpir|Kumpir|Kumpir (loaded baked potato)|kumpir|potato_baked350 butter20 kasar50 corn30 olives15 pickles20 mayonnaise25|510|por510 pc510
sushi|Suşi (maki / nigiri)|Sushi|suşi,sushi roll,maki|rice220 salmon60 avocado20 cucumber15 sugar5|320|por200 pc30
ramen|Ramen / noodle çorbası|Ramen|noodle,noodle soup|vermicelli_raw90 egg50 chicken_breast60 mushroom30 soy_sauce25 sunflower_oil10|600|por600 bw600
fried_rice|Kızarmış pirinç (Çin usulü)|Fried rice|çin pilavı,fried rice|rice400 eggs_raw100 peas60 carrot50 sunflower_oil30 soy_sauce20|640|por250 bw250
stir_fry|Sebzeli tavuk / wok|Chicken stir-fry|wok,sebzeli tavuk,stir fry|chicken_breast250 broccoli150 pepper120 carrot80 soy_sauce25 sunflower_oil25|640|por300 pl300
chicken_curry|Köri soslu tavuk|Chicken curry|körili tavuk,curry|chicken_breast300 cream120 onion100 tomato100 sunflower_oil25|680|por250 bw250
pasta_creamy|Kremalı makarna|Creamy pasta|alfredo,kremalı mantarlı makarna,karbonara,carbonara|pasta400 cream120 parmesan25 mushroom80 butter15|630|por300 pl300
pasta_tomato|Domates soslu makarna|Pasta with tomato sauce|soslu makarna,napoliten makarna,salçalı makarna,pasta with tomato sauce|pasta400 tomato250 olive_oil25 tomato_paste20|640|por250 pl300
taco|Taco|Tacos|tako|tortilla30 beef_ground_80_45 lettuce15 tomato20 cheddar12|120|por240 pc120
burrito|Burrito|Burrito|burito|pita70 beef_ground_80_70 rice60 beans_kidney50 cheddar20 tomato30|295|por295 pc295
hotdog|Sosisli sandviç|Hot dog|hot dog,sosisli|bread50 sausage_beef50 ketchup10 mustard5|113|por113 pc113
falafel|Falafel|Falafel|falafel|chickpeas400 onion60 flour40 sunflower_oil55 parsley20|500|por100 pc20
overnight_oats|Yulaf lapası (sütlü, muzlu)|Oatmeal with milk and banana|yulaf lapası,porridge,sütlü yulaf|oats40 milk_semi200 banana60|290|por290 bw290
fruit_salad|Meyve salatası|Fruit salad|meyve tabağı,karışık meyve,meyve|apple150 banana120 orange150 strawberry100 kiwi75|590|por200 bw200
smoothie|Muzlu süt / smoothie|Banana smoothie|muzlu süt,smoothie,milkshake|banana118 milk_semi250 honey7|370|por370 gl250
latte|Latte / sütlü kahve|Latte|latte,sütlü kahve,cappuccino,kapuçino|milk_whole200 espresso60|255|por255 gl255 cup255
acai_yogurt_bowl|Yoğurt kasesi (granola, meyve)|Yogurt bowl with granola|yoğurt kasesi,granola kasesi,yogurt bowl|yogurt200 granola35 strawberry60 blueberry30 honey7|332|por332 bw332
avocado_toast|Avokadolu yumurtalı ekmek|Avocado toast with egg|avokadolu tost,avokado tost|bread_ww50 avocado60 egg50 olive_oil3|163|por163 pc163
fish_chips|Balık ve patates kızartması|Fish and chips|balık patates,fish and chips|cod150 flour35 sunflower_oil20 fries150|355|por355 pl355
kokorec|Kokoreç / uykuluk (ekmek arası)|Grilled offal sandwich|kokoreç|lamb_ground90 bread_french100 tomato20|205|por205 pc205
midye_dolma|Midye dolma|Stuffed mussels|midye|rice_raw150 mussel250 olive_oil50 onion120|650|por100 pc20
"""
extra = dict(lentils_dry=2644283, eggs_raw=171287, mussel=174217)
for k, v in extra.items(): N[k] = usda(v)
N['lentils_dry'].update(kcal=N['lentils_dry']['est'])
ids = sorted(N, key=len, reverse=True)
for line in R.strip().splitlines():
    i, tr, en, al, ing, total, u = line.split('|'); t = [0] * 5; used = []
    for tok in ing.split():
        k = next((k for k in ids if re.fullmatch(re.escape(k) + r'_?\d+', tok)), None); assert k, (i, tok)
        g = int(re.search(r'(\d+)$', tok[len(k):])[1]); n = N[k]; used.append([k, g])
        for j, x in enumerate(('kcal', 'p', 'c', 'f', 'fb')): t[j] += n[x] * g / 100
    n = [x * 100 / int(total) for x in t]
    if '-v' in sys.argv: print(f"{i:18} {n[0]:5.0f} P{n[1]:5.1f} C{n[2]:5.1f} F{n[3]:5.1f} | {tr}")
    out.append(dict(id=i, tr=tr, en=en, al=al.split(','), n=n, u=units(u), est=1))
for o in out: o['n'] = [round(o['n'][0])] + [round(x, 1) for x in o['n'][1:]]
assert len({o['id'] for o in out}) == len(out)
json.dump(out, open(os.path.join(HERE, '../assets/data/foods.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'besin')
