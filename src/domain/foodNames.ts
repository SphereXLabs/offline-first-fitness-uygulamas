import type { ExtraLang } from '@/i18n';
import { lazy, lazyRecord } from './lazy';

/**
 * Besinlerin Almanca | Fransızca | İspanyolca | İtalyanca | Portekizce adları (foods.json id'siyle).
 * İlk ad ekranda görünür; noktalı virgülden sonrakiler yazılanı tanımak içindir.
 * tests/i18n.test.ts her besinin beş dilde adı olduğunu denetler.
 */
const TABLE = `
chicken_breast|Hähnchenbrust (gegart);Hähnchenbrustfilet;Hühnerbrust;Hähnchen;Hähnchenfilet;Huhn;Hühnchen|Blanc de poulet (cuit);Poulet;Poulet grillé;Filet de poulet;Escalope de poulet;Poitrine de poulet;Blancs de poulet|Pechuga de pollo (cocinada);Pollo;Pechuga;Pollo a la plancha;Filete de pollo;Pechuga de pollo a la plancha|Petto di pollo (cotto);Pollo;Pollo alla griglia;Pollo alla piastra;Fettina di pollo;Pollo ai ferri|Peito de frango (cozido);Frango;Frango grelhado;Filé de frango;Peito de frango grelhado;Frango desfiado
chicken_breast_raw|Hähnchenbrust (roh);Hähnchenbrust roh|Blanc de poulet (cru);Blanc de poulet cru|Pechuga de pollo (cruda);Pechuga de pollo cruda|Petto di pollo (crudo);Petto di pollo crudo|Peito de frango (cru);Peito de frango cru
chicken_thigh|Hähnchenschenkel (gegart);Hähnchenoberschenkel;Hähnchenkeule|Haut de cuisse de poulet;Cuisse de poulet|Contramuslo de pollo;Muslo de pollo|Sovracoscia di pollo;Coscia di pollo|Sobrecoxa de frango;Coxa e sobrecoxa
chicken_drumstick|Hähnchenunterkeule;Hähnchenschlegel|Pilon de poulet|Jamoncito de pollo;Pata de pollo|Fuso di pollo;Fusello di pollo|Coxa de frango
chicken_wing|Hähnchenflügel;Chicken Wings|Ailes de poulet|Alitas de pollo;Alitas|Ali di pollo;Alette di pollo|Asa de frango;Asinhas de frango
turkey_breast|Putenbrust;Pute;Truthahn;Truthahnbrust;Putenschnitzel|Blanc de dinde;Dinde;Escalope de dinde|Pechuga de pavo;Pavo|Petto di tacchino;Tacchino;Fesa di tacchino|Peito de peru;Peru
turkey_deli|Putenbrustaufschnitt;Putenaufschnitt;Aufschnitt|Jambon de dinde;Blanc de dinde en tranches|Fiambre de pavo;Pavo en lonchas;Embutido de pavo|Affettato di tacchino;Tacchino affettato;Bresaola di tacchino|Peito de peru fatiado;Blanquet de peru;Peito de peru defumado
beef_ground|Rinderhackfleisch (mager);Hackfleisch;Rinderhack;Tatar;Hack|Bœuf haché maigre (cuit);Bœuf haché;Steak haché;Viande hachée;Steak haché 5%|Carne picada magra (cocinada);Carne picada;Carne molida;Ternera picada|Macinato magro (cotto);Macinato;Carne macinata;Macinato di manzo;Carne trita|Carne moída magra (cozida);Carne moída;Patinho moído;Carne moída magra
beef_ground_80|Rinderhackfleisch 20 % Fett;Hackfleisch 20% Fett|Bœuf haché 20 %;Steak haché 20%|Carne picada 20 % grasa|Macinato 20% di grassi|Carne moída 20% de gordura;Acém moído
beef_ground_raw|Rinderhackfleisch (roh);Hackfleisch roh|Bœuf haché (cru);Viande hachée crue|Carne picada (cruda);Carne picada cruda|Macinato (crudo);Macinato crudo|Carne moída (crua);Carne moída crua
beef_steak|Rindersteak;Steak;Rinderfilet;Rumpsteak;Rindfleisch|Steak de bœuf;Steak;Entrecôte;Bavette;Rumsteck;Bœuf|Filete de ternera;Bistec;Ternera;Entrecot;Solomillo;Carne de res;Filete de res|Bistecca di manzo;Bistecca;Manzo;Tagliata;Filetto di manzo;Fettina di manzo;Carne rossa|Bife de boi;Bife;Carne bovina;Alcatra;Patinho;Filé mignon;Contrafilé;Carne vermelha
beef_stew|Rindergulasch (gegart);Rinderwürfel;Gulasch|Bœuf en dés (cuit);Bœuf à braiser|Ternera en dados (cocinada);Ternera guisada|Bocconcini di manzo (cotti);Spezzatino|Carne em cubos (cozida);Músculo cozido
beef_stew_raw|Rindergulasch (roh);Rinderwürfel roh|Bœuf en dés (cru)|Ternera en dados (cruda)|Bocconcini di manzo (crudi)|Carne em cubos (crua)
lamb_leg|Lammkeule;Lamm|Gigot d'agneau;Agneau|Pierna de cordero;Cordero|Cosciotto d'agnello;Agnello|Pernil de cordeiro;Cordeiro
lamb_loin|Lammkotelett;Lammlachs|Côtelettes d'agneau;Côte d'agneau|Chuletas de cordero|Costolette d'agnello|Costeleta de cordeiro
lamb_ground|Lammhackfleisch;Lammhack|Agneau haché|Cordero picado|Macinato d'agnello|Cordeiro moído
liver|Rinderleber;Leber|Foie de bœuf;Foie de veau;Foie|Hígado de ternera;Hígado|Fegato di manzo;Fegato|Fígado bovino;Bife de fígado;Fígado
sausage_beef|Rinderwurst;Bratwurst;Wurst;Würstchen|Saucisse de bœuf;Saucisse;Merguez|Salchicha de ternera;Salchicha;Salchichas;Chorizo|Salsiccia di manzo;Salsiccia|Linguiça bovina;Linguiça;Salsicha
salami|Rindersalami;Salami|Salami de bœuf;Saucisson;Salami|Salami de ternera;Salami;Salchichón|Salame di manzo;Salame|Salame bovino;Salame
pastrami|Pastrami|Pastrami;Bœuf séché|Pastrami;Cecina|Pastrami;Bresaola|Pastrami
salmon|Lachs (gegart);Lachs;Lachsfilet;Räucherlachs|Saumon (cuit);Saumon;Pavé de saumon;Filet de saumon|Salmón (cocinado);Salmón;Filete de salmón|Salmone (cotto);Salmone;Filetto di salmone;Trancio di salmone|Salmão (cozido);Salmão;Filé de salmão;Salmão grelhado
tuna|Thunfisch im eigenen Saft;Thunfisch;Thunfisch Dose|Thon au naturel;Thon;Thon en boîte|Atún al natural;Atún;Lata de atún;Atún en lata|Tonno al naturale;Tonno;Tonno in scatola|Atum em água;Atum;Atum em lata;Atum light
sea_bass|Wolfsbarsch;Dorade|Bar;Loup de mer;Daurade;Dorade|Lubina;Dorada|Branzino;Spigola;Orata|Robalo;Dourado
trout|Forelle|Truite|Trucha|Trota|Truta
mackerel|Makrele|Maquereau|Caballa|Sgombro|Cavala;Cavalinha
sardine|Sardinen (Dose);Sardinen;Sardine|Sardines (en boîte);Sardines;Sardine|Sardinas (en lata);Sardinas;Sardina|Sardine (in scatola);Sardine;Sarde|Sardinha (em lata);Sardinha;Sardinhas
cod|Kabeljau;Dorsch;Seelachs;Weißfisch;Fisch;Fischfilet|Cabillaud;Colin;Lieu;Poisson blanc;Poisson;Merlu|Bacalao fresco;Bacalao;Merluza;Pescado blanco;Pescado|Merluzzo;Nasello;Pesce bianco;Pesce;Platessa|Bacalhau fresco;Bacalhau;Merluza;Tilápia;Peixe branco;Peixe
anchovy_raw|Sardellen (roh);Sardellen;Anchovis|Anchois (crus);Anchois|Boquerones (crudos);Boquerones;Anchoas|Alici (crude);Alici;Acciughe|Anchova (crua);Anchova;Manjubinha
shrimp|Garnelen;Shrimps;Krabben|Crevettes;Crevette;Gambas|Gambas;Camarones;Langostinos;Camarón|Gamberi;Gamberetti;Gambero|Camarão;Camarões
egg|Ei (gekocht);Ei;Eier;Hühnerei;gekochtes Ei;gekochte Eier|Œuf (dur);Œuf;Œufs;Œuf dur;Œufs durs;Œuf à la coque|Huevo (cocido);Huevo;Huevos;Huevo duro;Huevos cocidos;Huevos duros|Uovo (sodo);Uovo;Uova;Uova sode;Uovo sodo|Ovo (cozido);Ovo;Ovos;Ovos cozidos;Ovo cozido;Ovo inteiro;Ovos inteiros
egg_fried|Spiegelei;Spiegeleier|Œuf au plat;Œufs au plat|Huevo frito;Huevos fritos;Huevo a la plancha|Uovo al tegamino;Uova al tegamino;Uovo fritto;Uova all'occhio di bue|Ovo frito;Ovos fritos
egg_scrambled|Rührei;Rühreier|Œufs brouillés|Huevos revueltos;Revuelto|Uova strapazzate|Ovos mexidos;Ovo mexido
omelette|Omelett|Omelette|Tortilla francesa;Tortilla de huevos;Tortilla de huevo;Omelette;Omelet|Omelette;Frittata|Omelete
egg_white|Eiklar;Eiweiß vom Ei;Eiweiss Ei;Eiklar flüssig|Blanc d'œuf;Blancs d'œufs|Clara de huevo;Claras;Claras de huevo;Clara|Albume;Albumi;Bianco d'uovo|Clara de ovo;Claras;Claras de ovo;Clara
egg_yolk|Eigelb;Eidotter|Jaune d'œuf;Jaunes d'œufs|Yema de huevo;Yema;Yemas|Tuorlo;Tuorli|Gema de ovo;Gema;Gemas
milk_whole|Vollmilch;Milch 3,5 %|Lait entier|Leche entera|Latte intero|Leite integral
milk_semi|Fettarme Milch;Milch;Milch 1,5 %|Lait demi-écrémé;Lait|Leche semidesnatada;Leche;Leche semi|Latte parzialmente scremato;Latte|Leite semidesnatado;Leite
milk_skim|Magermilch;Entrahmte Milch|Lait écrémé|Leche desnatada;Leche descremada|Latte scremato|Leite desnatado
yogurt|Naturjoghurt;Joghurt;Jogurt|Yaourt nature;Yaourt;Yogourt;Yaourt entier|Yogur natural;Yogur;Yogurt|Yogurt intero;Yogurt;Yogurt bianco|Iogurte natural;Iogurte
yogurt_low|Fettarmer Joghurt;Joghurt 1,5 %|Yaourt allégé;Yaourt 0%|Yogur desnatado;Yogur bajo en grasa|Yogurt magro|Iogurte desnatado;Iogurte light
yogurt_strained|Griechischer Joghurt|Yaourt grec;Yaourt à la grecque|Yogur griego|Yogurt greco|Iogurte grego
yogurt_strained0|Skyr;Griechischer Joghurt 0 %|Skyr;Yaourt grec 0%;Yaourt grec allégé|Yogur griego 0%;Skyr;Yogur griego desnatado|Yogurt greco 0%;Skyr;Yogurt greco magro|Iogurte grego 0%;Skyr;Iogurte grego light;Iogurte grego zero
kefir|Kefir|Kéfir|Kéfir|Kefir|Kefir
white_cheese|Feta;Schafskäse;Hirtenkäse|Feta|Queso feta;Feta;Queso blanco|Feta;Formaggio feta|Queijo feta;Queijo branco;Queijo minas;Queijo coalho
kasar|Gouda;Käse;Schnittkäse;Edamer;Emmentaler|Gouda;Fromage;Emmental;Comté;Gruyère|Queso gouda;Queso;Queso curado;Queso semicurado;Queso tierno;Queso manchego;Manchego|Gouda;Formaggio;Fontina;Emmental;Formaggio stagionato|Queijo gouda;Queijo;Queijo prato;Queijo mussarela;Muçarela
cheddar|Cheddar|Cheddar|Queso cheddar;Cheddar|Cheddar|Queijo cheddar;Cheddar
mozzarella|Mozzarella|Mozzarella|Mozzarella;Queso mozzarella;Queso fresco|Mozzarella;Fior di latte|Mozzarella;Mussarela de búfala
curd_cheese|Magerquark;Quark;Hüttenkäse;Körniger Frischkäse;Topfen|Fromage blanc 0%;Cottage;Cottage cheese;Fromage blanc|Requesón;Queso fresco batido;Cottage;Queso cottage;Queso batido|Fiocchi di latte;Ricotta magra;Ricotta;Cottage|Queijo cottage;Cottage;Ricota;Requeijão light
goat_cheese|Ziegenkäse|Fromage de chèvre;Chèvre|Queso de cabra|Formaggio di capra;Caprino|Queijo de cabra
parmesan|Parmesan|Parmesan|Parmesano;Queso parmesano|Parmigiano;Parmigiano Reggiano;Grana;Grana Padano|Parmesão;Queijo parmesão
cream_cheese|Frischkäse|Fromage à tartiner;Fromage frais|Queso crema;Queso de untar;Philadelphia|Formaggio spalmabile;Philadelphia|Cream cheese;Requeijão;Requeijão cremoso
butter|Butter|Beurre|Mantequilla|Burro|Manteiga
olive_oil|Olivenöl;Öl|Huile d'olive;Huile|Aceite de oliva;Aceite;AOVE|Olio d'oliva;Olio;Olio extravergine;Olio EVO;Olio extravergine d'oliva|Azeite de oliva;Azeite;Óleo
sunflower_oil|Sonnenblumenöl;Rapsöl|Huile de tournesol;Huile de colza|Aceite de girasol|Olio di semi;Olio di girasole|Óleo de girassol;Óleo de soja
rice|Weißer Reis (gekocht);Reis;Reis gekocht;Basmatireis;Jasminreis|Riz blanc (cuit);Riz;Riz cuit;Riz basmati|Arroz blanco (cocido);Arroz;Arroz cocido;Arroz basmati|Riso bianco (cotto);Riso;Riso basmati;Riso cotto|Arroz branco (cozido);Arroz;Arroz cozido;Arroz basmati
rice_raw|Weißer Reis (roh);Reis roh;Reis ungekocht|Riz blanc (cru);Riz cru;Riz sec|Arroz blanco (crudo);Arroz crudo;Arroz en seco|Riso bianco (crudo);Riso crudo|Arroz branco (cru);Arroz cru
rice_brown|Naturreis (gekocht);Naturreis;Vollkornreis;Brauner Reis|Riz complet (cuit);Riz complet;Riz brun|Arroz integral (cocido);Arroz integral|Riso integrale (cotto);Riso integrale;Riso venere|Arroz integral (cozido);Arroz integral
bulgur|Bulgur (gekocht);Bulgur|Boulgour (cuit);Boulgour|Bulgur (cocido);Bulgur|Bulgur (cotto);Bulgur;Farro|Triguilho (cozido);Triguilho;Trigo para quibe
bulgur_raw|Bulgur (roh);Bulgur roh|Boulgour (cru);Boulgour cru|Bulgur (crudo);Bulgur crudo|Bulgur (crudo);Bulgur crudo|Triguilho (cru);Triguilho cru
pasta|Nudeln (gekocht);Nudeln;Pasta;Spaghetti;Penne|Pâtes (cuites);Pâtes;Spaghettis;Pâtes cuites|Pasta (cocida);Pasta;Macarrones;Espaguetis;Fideos;Pasta cocida|Pasta (cotta);Pasta;Spaghetti;Penne;Pasta cotta;Pasta in bianco|Macarrão (cozido);Macarrão;Massa;Espaguete;Macarrão cozido
pasta_ww|Vollkornnudeln;Vollkornpasta|Pâtes complètes;Pâtes semi-complètes|Pasta integral;Macarrones integrales;Espaguetis integrales|Pasta integrale|Macarrão integral;Massa integral
oats|Haferflocken;Hafer;Porridge Flocken|Flocons d'avoine;Avoine;Flocons avoine|Copos de avena;Avena;Avena en copos|Fiocchi d'avena;Avena;Fiocchi avena|Aveia em flocos;Aveia;Farelo de aveia;Flocos de aveia
granola|Granola;Müsli;Knuspermüsli|Granola;Muesli|Granola;Muesli|Granola;Muesli|Granola;Musli
cornflakes|Cornflakes;Frühstücksflocken|Corn flakes;Pétales de maïs;Céréales|Copos de maíz;Cereales;Corn flakes|Corn flakes;Cereali;Fiocchi di mais|Corn flakes;Cereal matinal;Sucrilhos;Flocos de milho
quinoa|Quinoa (gekocht);Quinoa|Quinoa (cuit);Quinoa|Quinoa (cocida);Quinoa;Quinua|Quinoa (cotta);Quinoa|Quinoa (cozida);Quinoa;Quinua
couscous|Couscous (gekocht);Couscous|Semoule (cuite);Couscous;Semoule|Cuscús (cocido);Cuscús;Couscous|Cous cous (cotto);Cous cous;Couscous;Cuscus|Cuscuz marroquino;Cuscuz;Couscous
bread|Weißbrot;Brot;Toast;Toastbrot;Brötchen;Weißbrot Scheibe|Pain blanc;Pain;Pain de mie|Pan blanco;Pan;Pan de molde;Tostada;Tostadas|Pane bianco;Pane;Pane in cassetta;Pan bauletto|Pão branco;Pão;Pão de forma;Torrada
bread_ww|Vollkornbrot;Vollkorntoast;Vollkornbrötchen;Eiweißbrot|Pain complet;Pain aux céréales;Pain intégral;Pain semi-complet|Pan integral;Pan de molde integral;Tostada integral;Tostadas integrales;Pan integral de molde|Pane integrale;Pane in cassetta integrale;Pane ai cereali;Fette biscottate integrali|Pão integral;Pão de forma integral;Torrada integral
bread_rye|Roggenbrot;Mischbrot;Schwarzbrot;Pumpernickel|Pain de seigle|Pan de centeno|Pane di segale|Pão de centeio
bread_french|Baguette|Baguette;Pain baguette;Baguette tradition|Barra de pan;Baguette|Baguette;Pane francese;Ciabatta;Rosetta|Pão francês;Baguete;Pãozinho;Pão de sal
pita|Fladenbrot;Pitabrot;Pita|Pain pita;Pita|Pan de pita;Pita|Pane pita;Pita;Piadina|Pão sírio;Pão pita;Pão árabe
tortilla|Tortilla-Wrap;Tortilla;Wrap|Tortilla de blé;Tortilla;Wrap;Galette de blé|Tortilla de trigo;Tortilla de maíz;Wrap;Fajita;Tortitas de trigo|Tortilla;Tortilla di grano;Wrap|Tortilha de trigo;Tortilha;Wrap;Rap10;Tapioca
potato|Kartoffeln (gekocht);Kartoffeln;Kartoffel;Salzkartoffeln;Pellkartoffeln|Pommes de terre (bouillies);Pommes de terre;Pomme de terre;Pommes de terre vapeur;Patates|Patata (cocida);Patata;Patatas;Papa;Papas;Patatas cocidas;Patata cocida|Patate (lesse);Patate;Patata;Patate bollite;Patate lesse|Batata (cozida);Batata;Batatas;Batata inglesa;Batata cozida
potato_baked|Ofenkartoffel;Backkartoffel;Ofenkartoffeln|Pomme de terre au four;Pommes de terre au four|Patata asada;Patata al horno;Patatas al horno|Patate al forno;Patata al forno|Batata assada
potato_mashed|Kartoffelpüree;Kartoffelbrei;Püree|Purée de pommes de terre;Purée|Puré de patatas;Puré de papas;Puré|Purè di patate;Purè|Purê de batata;Purê
fries|Pommes frites;Pommes|Frites;Pommes frites|Patatas fritas;Papas fritas|Patatine fritte;Patate fritte|Batata frita;Batatas fritas
sweet_potato|Süßkartoffel;Süßkartoffeln|Patate douce;Patates douces|Boniato;Batata;Camote;Boniato asado|Patata dolce;Patate dolci;Patata americana;Batata|Batata-doce;Batata doce;Batata doce cozida
corn|Mais (gekocht);Mais;Zuckermais;Maiskolben|Maïs doux;Maïs|Maíz dulce;Maíz;Elote;Choclo|Mais dolce;Mais;Pannocchia|Milho cozido;Milho;Milho verde
lentils|Linsen (gekocht);Linsen|Lentilles (cuites);Lentilles|Lentejas (cocidas);Lentejas|Lenticchie (cotte);Lenticchie|Lentilha (cozida);Lentilha;Lentilhas
chickpeas|Kichererbsen (gekocht);Kichererbsen|Pois chiches (cuits);Pois chiches|Garbanzos (cocidos);Garbanzos|Ceci (cotti);Ceci|Grão-de-bico (cozido);Grão de bico
beans_white|Weiße Bohnen (gekocht);Weiße Bohnen|Haricots blancs (cuits);Haricots blancs|Alubias blancas (cocidas);Alubias;Judías blancas;Alubias blancas|Fagioli cannellini (cotti);Cannellini;Fagioli;Fagioli bianchi|Feijão branco (cozido);Feijão branco
beans_kidney|Kidneybohnen (gekocht);Kidneybohnen;Bohnen|Haricots rouges (cuits);Haricots rouges;Haricots secs|Alubias rojas (cocidas);Alubias rojas;Frijoles;Frijoles rojos;Judías rojas|Fagioli rossi (cotti);Fagioli rossi;Fagioli borlotti;Borlotti|Feijão vermelho (cozido);Feijão carioca;Feijão;Feijão cozido;Feijão vermelho
black_beans|Schwarze Bohnen (gekocht);Schwarze Bohnen|Haricots noirs (cuits);Haricots noirs|Frijoles negros (cocidos);Frijoles negros;Alubias negras;Judías negras|Fagioli neri (cotti);Fagioli neri|Feijão preto (cozido);Feijão preto
peas|Erbsen (gekocht);Erbsen|Petits pois (cuits);Petits pois|Guisantes (cocidos);Guisantes;Chícharos;Arvejas|Piselli (cotti);Piselli|Ervilha (cozida);Ervilha;Ervilhas
tofu|Tofu|Tofu|Tofu|Tofu|Tofu
hummus|Hummus|Houmous;Hummus|Hummus|Hummus|Homus;Hummus
tomato|Tomate;Tomaten;Kirschtomaten|Tomate;Tomates;Tomates cerises|Tomate;Tomates;Jitomate;Tomates cherry|Pomodoro;Pomodori;Pomodorini|Tomate;Tomates;Tomate cereja
cucumber|Gurke;Gurken;Salatgurke|Concombre|Pepino|Cetriolo;Cetrioli|Pepino
pepper|Grüne Paprika;Paprika;Rote Paprika|Poivron vert;Poivron;Poivrons;Poivron rouge|Pimiento verde;Pimiento;Pimientos;Pimiento rojo|Peperone verde;Peperone;Peperoni|Pimentão verde;Pimentão;Pimentão vermelho
onion|Zwiebel;Zwiebeln|Oignon;Oignons|Cebolla|Cipolla;Cipolle|Cebola
garlic|Knoblauch;Knoblauchzehe|Ail;Gousse d'ail|Ajo;Diente de ajo|Aglio;Spicchio d'aglio|Alho;Dente de alho
carrot|Karotte;Karotten;Möhre;Möhren|Carotte;Carottes;Carottes râpées|Zanahoria;Zanahorias|Carota;Carote|Cenoura;Cenouras
lettuce|Kopfsalat;Salat;Eisbergsalat;Blattsalat|Laitue;Salade;Salade verte;Feuilles de salade|Lechuga;Ensalada;Ensalada verde|Lattuga;Insalata;Insalata verde;Insalata mista|Alface;Salada;Salada verde;Folhas verdes
arugula|Rucola|Roquette|Rúcula|Rucola|Rúcula
cabbage|Weißkohl (roh);Weißkohl;Kohl;Rotkohl|Chou blanc (cru);Chou;Chou blanc;Chou rouge|Repollo (crudo);Repollo;Col|Cavolo cappuccio (crudo);Cavolo;Verza;Cavolo cappuccio|Repolho (cru);Repolho;Couve
broccoli|Brokkoli (gekocht);Brokkoli;Broccoli|Brocoli (cuit);Brocoli;Brocolis|Brócoli (cocido);Brócoli;Brécol|Broccoli (cotti);Broccoli;Broccolo|Brócolis (cozido);Brócolis;Brócolos
cauliflower|Blumenkohl (gekocht);Blumenkohl|Chou-fleur (cuit);Chou-fleur|Coliflor (cocida);Coliflor|Cavolfiore (cotto);Cavolfiore|Couve-flor (cozida);Couve flor
spinach|Spinat (roh);Spinat;Babyspinat|Épinards (crus);Épinards;Épinard|Espinacas (crudas);Espinacas;Espinaca|Spinaci (crudi);Spinaci|Espinafre (cru);Espinafre
zucchini|Zucchini (gekocht);Zucchini|Courgette (cuite);Courgette;Courgettes|Calabacín (cocido);Calabacín|Zucchine (cotte);Zucchine;Zucchina;Zucchini|Abobrinha (cozida);Abobrinha
eggplant|Aubergine (gegart);Aubergine|Aubergine (cuite);Aubergine;Aubergines|Berenjena (cocida);Berenjena|Melanzana (cotta);Melanzana;Melanzane|Berinjela (cozida);Berinjela
mushroom|Champignons;Pilze|Champignons;Champignons de Paris|Champiñones;Setas;Champiñón|Funghi;Champignon|Cogumelos;Champignon;Cogumelo
beet|Rote Bete;Rote Beete|Betterave;Betteraves|Remolacha|Barbabietola;Rapa rossa|Beterraba
radish|Radieschen;Rettich|Radis|Rábano;Rábanos|Ravanello;Ravanelli|Rabanete
leek|Lauch (roh);Lauch;Porree|Poireau (cru);Poireau;Poireaux|Puerro (crudo);Puerro|Porro (crudo);Porro;Porri|Alho-poró (cru);Alho poró
asparagus|Spargel (gekocht);Spargel|Asperges (cuites);Asperges|Espárragos (cocidos);Espárragos|Asparagi (cotti);Asparagi|Aspargos (cozidos);Aspargos
green_beans|Grüne Bohnen (gekocht);Grüne Bohnen|Haricots verts (cuits);Haricots verts|Judías verdes (cocidas);Judías verdes;Ejotes;Vainitas|Fagiolini (cotti);Fagiolini|Vagem (cozida);Vagem
celeriac|Knollensellerie (gekocht);Sellerie;Knollensellerie|Céleri-rave (cuit);Céleri;Céleri rave|Apionabo (cocido);Apio;Apionabo|Sedano rapa (cotto);Sedano;Sedano rapa|Aipo-rábano (cozido);Salsão;Aipo
parsley|Petersilie|Persil|Perejil|Prezzemolo|Salsinha;Salsa
pickles|Gewürzgurken;Essiggurken|Cornichons;Pickles|Pepinillos;Encurtidos|Sottaceti;Cetriolini|Picles;Conserva
olives|Schwarze Oliven;Oliven|Olives noires;Olives|Aceitunas negras;Aceitunas;Olivas|Olive nere;Olive|Azeitonas pretas;Azeitonas;Azeitona
olives_green|Grüne Oliven|Olives vertes|Aceitunas verdes|Olive verdi|Azeitonas verdes
apple|Apfel;Äpfel|Pomme;Pommes|Manzana;Manzanas|Mela;Mele|Maçã;Maçãs
banana|Banane;Bananen|Banane;Bananes|Plátano;Banana;Plátanos;Guineo|Banana;Banane|Banana;Bananas;Banana prata
orange|Orange;Orangen;Apfelsine|Orange;Oranges|Naranja;Naranjas|Arancia;Arance|Laranja;Laranjas
mandarin|Mandarine;Mandarinen;Clementine|Mandarine;Mandarines;Clémentine;Clémentines|Mandarina;Mandarinas|Mandarino;Mandarini;Clementine|Tangerina;Mexerica;Bergamota
strawberry|Erdbeeren;Erdbeere|Fraises;Fraise|Fresas;Fresa;Frutillas|Fragole;Fragola|Morangos;Morango
blueberry|Heidelbeeren;Blaubeeren;Beeren|Myrtilles;Fruits rouges|Arándanos;Frutos rojos|Mirtilli;Frutti di bosco|Mirtilos;Mirtilo;Blueberry;Frutas vermelhas
raspberry|Himbeeren|Framboises|Frambuesas|Lamponi|Framboesas;Framboesa
grapes|Weintrauben;Trauben|Raisin;Raisins frais;Raisin blanc|Uvas;Uva|Uva|Uvas;Uva
watermelon|Wassermelone|Pastèque|Sandía|Anguria;Cocomero|Melancia
melon|Melone;Honigmelone;Cantaloupe-Melone|Melon|Melón|Melone|Melão
peach|Pfirsich;Pfirsiche;Nektarine|Pêche;Pêches;Nectarine|Melocotón;Durazno;Nectarina|Pesca;Pesche;Nettarina|Pêssego;Pêssegos;Nectarina
pear|Birne;Birnen|Poire;Poires|Pera;Peras|Pera;Pere|Pera;Peras
apricot|Aprikose;Aprikosen;Marille|Abricot;Abricots|Albaricoque;Albaricoques;Damasco|Albicocca;Albicocche|Damasco;Damascos
apricot_dried|Getrocknete Aprikosen;Trockenaprikosen|Abricots secs|Orejones;Albaricoques secos|Albicocche secche|Damasco seco;Damascos secos
plum|Pflaume;Pflaumen;Zwetschge|Prune;Prunes|Ciruela;Ciruelas|Prugna;Prugne;Susina|Ameixa;Ameixas
prune|Trockenpflaumen;Dörrpflaumen|Pruneaux;Pruneau|Ciruelas pasas;Ciruela pasa|Prugne secche|Ameixa seca;Ameixas secas
cherry|Kirschen;Kirsche|Cerises;Cerise|Cerezas;Cereza|Ciliegie;Ciliegia|Cerejas;Cereja
fig|Feige;Feigen|Figue;Figues|Higo;Higos|Fico;Fichi|Figo;Figos
fig_dried|Getrocknete Feige;Getrocknete Feigen|Figue sèche;Figues sèches|Higo seco;Higos secos|Fico secco;Fichi secchi|Figo seco;Figos secos
pomegranate|Granatapfel|Grenade|Granada|Melagrana;Melograno|Romã
kiwi|Kiwi;Kiwis|Kiwi;Kiwis|Kiwi;Kiwis|Kiwi|Kiwi;Kiwis
pineapple|Ananas|Ananas|Piña;Ananá|Ananas|Abacaxi;Ananás
avocado|Avocado|Avocat;Avocats|Aguacate;Palta|Avocado|Abacate
mango|Mango|Mangue|Mango|Mango|Manga
grapefruit|Grapefruit;Pampelmuse|Pamplemousse|Pomelo;Toronja|Pompelmo|Toranja;Grapefruit
lemon|Zitrone;Zitronensaft|Citron;Jus de citron|Limón;Zumo de limón|Limone;Succo di limone|Limão;Suco de limão
date|Datteln;Dattel|Dattes;Datte|Dátiles;Dátil|Datteri;Dattero|Tâmaras;Tâmara
raisins|Rosinen|Raisins secs|Pasas;Uvas pasas|Uvetta;Uva passa|Uvas-passas;Uva passa
quince|Quitte|Coing|Membrillo|Mela cotogna|Marmelo
walnut|Walnüsse;Walnuss;Nüsse|Noix;Cerneaux de noix|Nueces;Nuez;Nueces de California|Noci;Noce|Nozes;Noz
almond|Mandeln;Mandel|Amandes;Amande|Almendras;Almendra|Mandorle;Mandorla|Amêndoas;Amêndoa
hazelnut|Haselnüsse;Haselnuss|Noisettes;Noisette|Avellanas;Avellana|Nocciole;Nocciola|Avelãs;Avelã
pistachio|Pistazien|Pistaches|Pistachos;Pistachio|Pistacchi;Pistacchio|Pistaches;Pistache
cashew|Cashewkerne;Cashews|Noix de cajou|Anacardos;Nueces de la India|Anacardi|Castanha de caju;Castanhas de caju;Castanha
peanut|Erdnüsse;Erdnuss|Cacahuètes;Arachides|Cacahuetes;Maní;Cacahuates|Arachidi|Amendoim;Amendoins
peanut_butter|Erdnussbutter;Erdnussmus|Beurre de cacahuète;Beurre de cacahuètes|Crema de cacahuete;Mantequilla de maní;Mantequilla de cacahuete|Burro di arachidi;Burro d'arachidi|Pasta de amendoim;Manteiga de amendoim
sunflower_seeds|Sonnenblumenkerne|Graines de tournesol|Pipas de girasol;Semillas de girasol;Pipas|Semi di girasole|Sementes de girassol
pumpkin_seeds|Kürbiskerne|Graines de courge|Semillas de calabaza;Pipas de calabaza|Semi di zucca|Sementes de abóbora
chia|Chiasamen;Chia|Graines de chia;Chia|Semillas de chía;Chía|Semi di chia;Chia|Sementes de chia;Chia;Semente de chia
flax|Leinsamen|Graines de lin|Semillas de lino;Linaza;Lino|Semi di lino|Linhaça;Semente de linhaça
sesame|Sesam;Sesamsamen|Graines de sésame;Sésame|Semillas de sésamo;Sésamo;Ajonjolí|Semi di sesamo;Sesamo|Gergelim;Semente de gergelim
tahini|Tahin;Tahini;Sesammus|Tahini;Tahin;Purée de sésame|Tahini;Tahín|Tahina;Tahin|Tahine;Tahini
molasses|Melasse|Mélasse|Melaza|Melassa|Melaço
honey|Honig|Miel|Miel|Miele|Mel
jam|Marmelade;Konfitüre|Confiture|Mermelada|Marmellata;Confettura|Geleia
sugar|Zucker|Sucre|Azúcar|Zucchero|Açúcar
choc_spread|Nuss-Nougat-Creme;Nutella|Pâte à tartiner;Nutella|Crema de cacao y avellanas;Nutella;Nocilla|Crema di nocciole e cacao;Nutella|Creme de avelã com cacau;Nutella
dark_choc|Zartbitterschokolade;Dunkle Schokolade|Chocolat noir|Chocolate negro;Chocolate amargo|Cioccolato fondente|Chocolate amargo;Chocolate 70%;Chocolate meio amargo
milk_choc|Milchschokolade;Schokolade|Chocolat au lait;Chocolat|Chocolate con leche;Chocolate|Cioccolato al latte;Cioccolato;Cioccolata|Chocolate ao leite;Chocolate
ice_cream|Eis;Eiscreme;Speiseeis|Glace;Crème glacée|Helado|Gelato|Sorvete
doughnut|Donut;Berliner;Krapfen|Donut;Beignet|Dónut;Rosquilla;Donut|Ciambella;Bombolone;Donut|Donut;Sonho
croissant|Croissant|Croissant;Pain au chocolat|Cruasán;Croissant|Cornetto;Croissant;Brioche|Croissant
cheesecake|Käsekuchen;Cheesecake|Cheesecake|Tarta de queso;Cheesecake|Cheesecake;Torta al formaggio|Cheesecake;Torta de queijo
choc_cake|Schokoladenkuchen;Schokokuchen;Kuchen|Gâteau au chocolat;Gâteau|Tarta de chocolate;Bizcocho;Tarta;Pastel de chocolate|Torta al cioccolato;Torta|Bolo de chocolate;Bolo
pancake|Pfannkuchen;Pancakes;Eierkuchen|Pancakes;Crêpes;Crêpe|Tortitas;Panqueques;Crepes|Pancake;Pancakes;Crêpes;Crepes|Panquecas;Panqueca;Crepioca
waffle|Waffel;Waffeln|Gaufre;Gaufres|Gofre;Gofres|Waffle;Cialda|Waffle
cookie|Schokokekse;Kekse;Keks;Cookies|Cookies au chocolat;Cookies;Biscuits;Cookie|Galletas con chocolate;Galletas;Galleta;Cookies|Biscotti al cioccolato;Biscotti;Biscotto;Cookies|Biscoitos com chocolate;Biscoitos;Biscoito;Bolacha;Cookies
halva|Halva|Halva|Halva;Halvah|Halva|Halva;Halawa
chips|Kartoffelchips;Chips|Chips|Patatas de bolsa;Papas de bolsa;Patatas chips|Patatine in busta;Patatine|Batata chips;Salgadinho;Chips
popcorn|Popcorn|Pop-corn;Popcorn|Palomitas;Palomitas de maíz|Popcorn;Pop corn|Pipoca
cracker|Cracker;Reiswaffeln;Zwieback|Crackers;Biscottes;Galettes de riz|Galletas saladas;Crackers;Tortitas de arroz;Tortitas de maíz|Cracker;Crackers;Gallette di riso;Gallette;Fette biscottate|Biscoito cream cracker;Biscoito de arroz;Biscoito salgado;Bolacha de arroz
pizza|Pizza (Käse);Pizza;Pizza Margherita|Pizza (fromage);Pizza;Pizza margherita|Pizza (queso);Pizza;Pizza margarita|Pizza margherita;Pizza;Pizza (formaggio)|Pizza (queijo);Pizza;Pizza de mussarela
hamburger|Hamburger;Burger|Hamburger;Burger|Hamburguesa|Hamburger;Panino hamburger|Hambúrguer;Burger
cheeseburger|Cheeseburger|Cheeseburger|Hamburguesa con queso|Cheeseburger|X-burger;Cheeseburger
nuggets|Chicken Nuggets;Nuggets|Nuggets de poulet;Nuggets|Nuggets de pollo;Nuggets|Nuggets di pollo;Nuggets;Crocchette di pollo|Nuggets de frango;Nuggets
fried_chicken|Frittiertes Hähnchen;Backhendl;Chicken Schnitzel|Poulet frit|Pollo frito;Pollo empanado|Pollo fritto;Cotoletta di pollo|Frango frito;Frango empanado
lasagna|Lasagne|Lasagnes;Lasagne|Lasaña|Lasagne;Lasagna|Lasanha
spaghetti_meat|Spaghetti Bolognese;Nudeln Bolognese|Spaghettis bolognaise;Pâtes bolognaise|Espaguetis a la boloñesa;Macarrones a la boloñesa;Pasta boloñesa|Pasta al ragù;Spaghetti al ragù;Pasta alla bolognese|Macarrão à bolonhesa;Espaguete à bolonhesa
mac_cheese|Käsenudeln;Käsespätzle;Mac and Cheese|Gratin de macaronis;Pâtes au fromage;Mac and cheese|Macarrones con queso|Pasta al formaggio;Mac and cheese|Macarrão com queijo
mayonnaise|Mayonnaise;Mayo|Mayonnaise|Mayonesa|Maionese|Maionese
ketchup|Ketchup|Ketchup|Kétchup;Ketchup|Ketchup|Ketchup
mustard|Senf|Moutarde|Mostaza|Senape|Mostarda
soy_sauce|Sojasauce;Sojasoße|Sauce soja|Salsa de soja|Salsa di soia|Molho shoyu;Molho de soja;Shoyu
tomato_paste|Tomatenmark|Concentré de tomates|Concentrado de tomate;Tomate concentrado|Concentrato di pomodoro|Extrato de tomate
cream|Sahne;Schlagsahne|Crème entière;Crème liquide;Crème|Nata;Nata para montar;Crema de leche|Panna;Panna da cucina|Creme de leite;Nata
sour_cream|Saure Sahne;Schmand;Crème fraîche|Crème fraîche;Crème aigre|Crema agria;Nata agria|Panna acida|Creme azedo
flour|Mehl;Weizenmehl|Farine;Farine de blé|Harina;Harina de trigo|Farina;Farina 00|Farinha de trigo;Farinha
cocoa|Kakaopulver;Kakao|Cacao en poudre;Cacao|Cacao en polvo;Cacao puro;Cacao|Cacao in polvere;Cacao amaro;Cacao|Cacau em pó;Cacau
whey|Whey-Proteinpulver;Whey;Proteinpulver;Eiweißpulver;Whey Protein;Eiweißshake;Proteinshake|Whey protéine;Whey;Protéine en poudre;Protéines en poudre;Shaker de protéines|Proteína whey en polvo;Whey;Proteína en polvo;Proteína whey;Batido de proteínas;Suero de leche;Batido de proteína|Proteine whey in polvere;Whey;Proteine in polvere;Proteine whey;Frullato proteico;Shake proteico|Whey protein em pó;Whey;Whey protein;Proteína em pó;Shake de whey;Shake proteico
coffee|Schwarzer Kaffee;Kaffee|Café noir;Café|Café solo;Café;Café negro|Caffè americano;Caffè lungo|Café preto;Café;Cafezinho;Café sem açúcar
espresso|Espresso|Expresso;Espresso|Expreso;Café expreso;Espresso|Espresso;Caffè;Caffè espresso|Café expresso;Espresso
tea|Tee (ungesüßt);Tee;Grüner Tee;Kräutertee|Thé (sans sucre);Thé;Thé vert;Tisane|Té (sin azúcar);Té;Té verde;Infusión|Tè (senza zucchero);Tè;Tè verde;Tisana|Chá (sem açúcar);Chá;Chá verde
cola|Cola;Coca-Cola|Cola;Coca;Coca-Cola|Refresco de cola;Cola;Coca-Cola;Coca Cola|Cola;Coca Cola;Coca|Refrigerante de cola;Coca-Cola;Refrigerante;Coca
orange_juice|Orangensaft;O-Saft|Jus d'orange;Jus de fruits;Jus|Zumo de naranja;Jugo de naranja;Zumo|Succo d'arancia;Spremuta d'arancia;Spremuta;Succo|Suco de laranja;Suco
energy_drink|Energydrink;Energy Drink|Boisson énergisante|Bebida energética|Energy drink;Bevanda energetica|Energético;Bebida energética
soy_milk|Sojamilch;Sojadrink|Lait de soja;Boisson soja|Leche de soja;Bebida de soja|Latte di soia;Bevanda di soia|Leite de soja;Bebida de soja
almond_milk|Mandelmilch;Mandeldrink|Lait d'amande;Boisson amande|Leche de almendras;Bebida de almendras|Latte di mandorla;Bevanda di mandorla;Latte di mandorle|Leite de amêndoas;Leite de amêndoa
oat_milk|Hafermilch;Haferdrink|Lait d'avoine;Boisson avoine|Leche de avena;Bebida de avena|Latte d'avena;Bevanda d'avena|Leite de aveia;Bebida de aveia
beer|Bier|Bière|Cerveza|Birra|Cerveja
red_wine|Rotwein;Wein|Vin rouge;Vin|Vino tinto;Vino|Vino rosso;Vino|Vinho tinto;Vinho
chestnut|Geröstete Maronen;Maronen;Esskastanien|Marrons grillés;Marrons;Châtaignes|Castañas asadas;Castañas|Caldarroste;Castagne|Castanhas portuguesas assadas;Castanha portuguesa
vermicelli_raw|Fadennudeln (trocken);Fadennudeln;Suppennudeln|Vermicelles (secs);Vermicelles|Fideos finos (secos);Fideos finos;Fideo cabellín|Vermicelli (secchi);Vermicelli;Capelli d'angelo|Aletria (seca);Aletria;Macarrão cabelo de anjo
broadbeans|Dicke Bohnen (gekocht);Dicke Bohnen;Saubohnen;Ackerbohnen|Fèves (cuites);Fèves|Habas (cocidas);Habas|Fave (cotte);Fave|Favas (cozidas);Favas;Fava
phyllo_raw|Filoteig;Yufka;Yufkateig|Pâte filo;Feuilles de brick|Masa filo|Pasta fillo|Massa filo
okra|Okra (gekocht);Okra|Gombos (cuits);Gombo;Gombos|Okra (cocida);Okra;Quingombó|Okra (cotta);Okra;Gombo|Quiabo (cozido);Quiabo
mercimek_corbasi|Linsensuppe (rote Linsen);Linsensuppe|Soupe de lentilles corail;Soupe de lentilles|Sopa de lentejas rojas;Sopa de lentejas;Crema de lentejas|Zuppa di lenticchie rosse;Zuppa di lenticchie|Sopa de lentilha vermelha;Sopa de lentilha
tavuk_corbasi|Hühnersuppe;Suppe|Soupe au poulet;Bouillon de poulet;Soupe|Sopa de pollo;Caldo de pollo;Sopa|Zuppa di pollo;Brodo di pollo;Zuppa|Canja de galinha;Sopa de frango;Sopa;Canja
yayla_corbasi|Joghurtsuppe|Soupe au yaourt|Sopa de yogur|Zuppa di yogurt|Sopa de iogurte
domates_corbasi|Tomatensuppe|Soupe de tomates;Soupe à la tomate|Sopa de tomate;Crema de tomate|Zuppa di pomodoro;Vellutata di pomodoro|Sopa de tomate;Creme de tomate
tarhana|Tarhana-Suppe;Gemüsesuppe|Soupe tarhana;Soupe de légumes|Sopa tarhana;Sopa de verduras;Crema de verduras|Zuppa tarhana;Minestrone;Zuppa di verdure;Passato di verdure|Sopa tarhana;Sopa de legumes
pirinc_pilavi|Türkischer Reispilaw;Reispilaw;Pilaw|Riz pilaf;Riz pilaf turc|Arroz pilaf;Pilaf de arroz|Riso pilaf;Risotto|Arroz pilaf turco;Arroz pilaf
bulgur_pilavi|Bulgurpilaw|Pilaf de boulgour|Pilaf de bulgur|Pilaf di bulgur|Pilaf de triguilho
kuru_fasulye|Weiße-Bohnen-Eintopf;Bohneneintopf|Ragoût de haricots blancs;Cassoulet|Guiso de alubias blancas;Potaje de alubias;Fabada|Stufato di fagioli bianchi;Pasta e fagioli|Ensopado de feijão branco;Feijoada
nohut_yemegi|Kichererbsen-Eintopf;Kichererbseneintopf|Ragoût de pois chiches|Guiso de garbanzos;Potaje de garbanzos;Cocido|Stufato di ceci|Ensopado de grão-de-bico
yesil_mercimek_yemegi|Linseneintopf|Ragoût de lentilles vertes;Petit salé aux lentilles|Guiso de lentejas;Lentejas guisadas;Lentejas estofadas|Stufato di lenticchie;Lenticchie in umido|Ensopado de lentilha
barbunya_pilaki|Bohnen in Olivenöl|Haricots à l'huile d'olive|Alubias rojas en aceite de oliva|Fagioli all'olio d'oliva;Fagioli all'uccelletto|Feijão ao azeite;Tutu de feijão
taze_fasulye|Grüne Bohnen in Olivenöl|Haricots verts à l'huile d'olive|Judías verdes en aceite de oliva;Judías verdes rehogadas|Fagiolini all'olio d'oliva;Fagiolini in padella|Vagem ao azeite;Vagem refogada
imam_bayildi|Imam bayildi (gefüllte Aubergine)|Imam bayildi (aubergine farcie);Aubergine farcie|Imam bayildi (berenjena rellena);Berenjena rellena|Imam bayildi (melanzana ripiena);Melanzana ripiena;Melanzane ripiene|Imam bayildi (berinjela recheada);Berinjela recheada
karniyarik|Karniyarik (Aubergine mit Hackfleisch)|Karniyarik (aubergine à la viande)|Karniyarik (berenjena con carne)|Karniyarik (melanzana con carne)|Karniyarik (berinjela com carne)
musakka|Moussaka|Moussaka|Musaca;Moussaka|Moussaka;Parmigiana;Parmigiana di melanzane|Moussaka;Mussaca
menemen|Menemen (Eier mit Tomate);Menemen;Schakschuka|Menemen (œufs à la tomate);Menemen;Shakshuka;Chakchouka|Menemen (huevos con tomate);Menemen;Shakshuka|Menemen (uova al pomodoro);Menemen;Shakshuka;Uova al pomodoro|Menemen (ovos com tomate);Menemen;Shakshuka
cilbir|Türkische Eier (Cilbir);Pochierte Eier|Œufs turcs (cilbir);Œufs pochés|Huevos turcos (cilbir);Huevos poché;Huevo escalfado|Uova alla turca (cilbir);Uova in camicia|Ovos turcos (cilbir);Ovo poché;Ovos pochê
sucuklu_yumurta|Eier mit Sucuk|Œufs au sucuk|Huevos con sucuk;Huevos con chorizo|Uova con sucuk|Ovos com sucuk;Ovos com linguiça
kofte|Frikadellen (gegrillt);Frikadelle;Frikadellen;Köfte;Buletten;Fleischbällchen|Boulettes de viande grillées;Boulettes de viande;Boulettes;Köfte|Albóndigas a la plancha;Albóndigas;Albóndiga|Polpette alla griglia;Polpette;Polpetta|Almôndegas grelhadas;Almôndegas;Almôndega;Kafta
cig_kofte|Cig Köfte (Bulgur, vegetarisch);Cig Köfte|Cig köfte (boulgour, sans viande);Cig kofte|Cig kofte (bulgur, sin carne)|Cig kofte (bulgur, senza carne)|Cig kofte (triguilho, sem carne)
icli_kofte|Kibbeh|Kebbé;Kibbeh|Kibbeh;Quipe|Kibbeh;Arancino|Quibe;Kibe
doner_tavuk|Hähnchendöner;Chicken Döner|Döner poulet;Kebab poulet|Döner de pollo;Shawarma de pollo|Döner di pollo;Kebab di pollo|Döner de frango;Shawarma de frango
doner_et|Dönerfleisch;Döner|Viande de kebab;Döner;Kebab|Carne de kebab;Döner|Carne di kebab;Kebab|Carne de döner;Döner
tavuk_doner_durum|Dürüm mit Hähnchen;Hähnchen Dürüm|Dürüm poulet|Dürüm de pollo;Durum de pollo|Dürüm di pollo;Piadina kebab pollo|Dürüm de frango;Wrap de frango
et_doner_durum|Döner-Dürüm;Dürüm;Döner im Brot|Dürüm kebab;Dürüm;Sandwich kebab|Dürüm de kebab;Dürüm;Durum;Kebab|Dürüm kebab;Piadina kebab;Panino kebab|Dürüm de kebab;Kebab;Shawarma
iskender|Iskender Kebab;Iskender|Iskender kebab;Iskender|Kebab Iskender;Iskender|Iskender kebab;Iskender|Kebab Iskender;Iskender
adana_kebap|Adana Kebab;Adana|Adana kebab;Adana|Kebab Adana|Adana kebab|Kebab Adana
tavuk_sis|Hähnchenspieß;Hähnchenspieße|Brochette de poulet;Brochettes de poulet|Brocheta de pollo;Pincho de pollo;Brochetas de pollo|Spiedino di pollo;Spiedini di pollo|Espetinho de frango;Espeto de frango
et_sis|Fleischspieß;Schaschlik;Lammspieß|Brochette d'agneau ou de bœuf;Brochettes de bœuf|Brocheta de carne;Pincho moruno|Spiedino di carne;Arrosticini;Spiedini di carne|Espetinho de carne;Churrasco;Espetinho
tavuk_sote|Hähnchengeschnetzeltes;Geschnetzeltes|Sauté de poulet;Émincé de poulet|Pollo salteado;Fajitas de pollo|Pollo saltato in padella;Straccetti di pollo;Bocconcini di pollo|Frango refogado;Frango em cubos;Frango em tiras
mantar_sote|Gebratene Champignons;Pilzpfanne|Champignons sautés;Poêlée de champignons|Champiñones salteados;Setas salteadas|Funghi trifolati;Funghi saltati|Cogumelos salteados;Cogumelos refogados
manti|Manti (türkische Teigtaschen);Manti;Tortellini;Maultaschen|Manti (raviolis turcs);Raviolis;Ravioli|Manti (raviolis turcos);Raviolis|Manti (ravioli turchi);Ravioli;Tortellini;Cappelletti|Manti (ravióli turco);Ravióli;Capeletti
lahmacun|Lahmacun;Türkische Pizza|Lahmacun;Pizza turque|Lahmacun;Pizza turca|Lahmacun;Pizza turca|Lahmacun;Esfiha;Esfiha de carne
pide_kiymali|Pide mit Hackfleisch|Pide à la viande hachée|Pide con carne picada|Pide con carne macinata|Pide com carne moída
pide_kasarli|Käse-Pide|Pide au fromage|Pide de queso|Pide al formaggio|Pide de queijo
borek|Käse-Börek;Börek|Börek au fromage;Börek;Quiche|Börek de queso;Börek;Empanada|Börek al formaggio;Börek;Torta salata|Börek de queijo;Börek;Torta salgada
gozleme|Gözleme (Käse);Gözleme|Gözleme (fromage);Gözleme;Galette au fromage|Gözleme (queso);Gözleme;Quesadilla|Gözleme (formaggio);Gözleme|Gözleme (queijo);Gözleme
simit|Simit (türkischer Sesamring);Simit;Brezel;Laugenbrezel;Bagel|Simit (bagel turc);Simit;Bagel|Simit (bagel turco);Simit;Bagel|Simit (bagel turco);Simit;Bagel;Taralli|Simit (bagel turco);Simit;Bagel
pogaca|Pogaca (Käsebrötchen);Käsebrötchen|Pogaca (petit pain au fromage)|Pogaca (bollo de queso);Bollo de queso;Pan de queso|Pogaca (panino al formaggio);Focaccia|Pogaca (pão recheado de queijo);Pão de queijo
yaprak_sarma|Gefüllte Weinblätter;Weinblätter|Feuilles de vigne farcies;Dolmas|Hojas de parra rellenas;Dolmas|Involtini di foglie di vite|Charutinho de folha de uva
etli_dolma|Gefüllte Paprika;Gefülltes Gemüse mit Fleisch|Légumes farcis à la viande;Tomates farcies;Poivrons farcis|Verduras rellenas de carne;Pimientos rellenos|Verdure ripiene di carne;Peperoni ripieni|Legumes recheados com carne;Pimentão recheado
ispanak_yemegi|Spinat-Eintopf;Rahmspinat|Épinards mijotés;Épinards cuits;Épinards à la crème|Guiso de espinacas;Espinacas salteadas;Espinacas cocidas|Spinaci in umido;Spinaci cotti;Spinaci saltati|Espinafre refogado;Couve refogada
pirasa_yemegi|Lauch in Olivenöl;Lauchgemüse|Poireaux à l'huile d'olive;Poireaux cuits;Fondue de poireaux|Puerros en aceite de oliva|Porri all'olio d'oliva|Alho-poró ao azeite
turlu|Gemüseeintopf;Gemüse;Ratatouille;Gemüsepfanne;Mischgemüse;Ofengemüse|Ragoût de légumes;Légumes;Ratatouille;Poêlée de légumes;Légumes verts|Guiso de verduras;Verduras;Pisto;Verduras salteadas;Verduras a la plancha;Verdura|Verdure miste in umido;Verdure;Ratatouille;Caponata;Verdure grigliate;Verdura;Contorno di verdure;Verdure miste|Ensopado de legumes;Legumes;Ratatouille;Legumes cozidos;Legumes refogados;Verduras
bezelye_yemegi|Erbseneintopf|Petits pois mijotés|Guiso de guisantes;Guisantes con jamón|Piselli in umido|Ensopado de ervilha
patates_yemegi|Kartoffeleintopf|Ragoût de pommes de terre|Guiso de patatas;Patatas guisadas|Patate in umido|Ensopado de batata
guvec|Rindfleischeintopf|Ragoût de bœuf;Bœuf bourguignon;Pot-au-feu|Estofado de ternera;Guiso de carne;Estofado|Spezzatino di manzo;Stufato di manzo;Brasato|Ensopado de carne;Carne de panela;Picadinho
hunkar_begendi|Hünkar begendi (Lamm auf Auberginenpüree)|Hünkar begendi (agneau, purée d'aubergine)|Hünkar begendi (cordero con puré de berenjena)|Hünkar begendi (agnello su purè di melanzane)|Hünkar begendi (cordeiro com purê de berinjela)
hamsi_tava|Frittierte Sardellen|Anchois frits;Friture de poisson|Boquerones fritos;Pescaíto frito|Alici fritte;Fritto misto|Manjubinha frita;Peixe frito
balik_ekmek|Fischbrötchen|Sandwich au poisson|Bocadillo de pescado|Panino con pesce|Sanduíche de peixe
coban_salata|Hirtensalat;Gurkensalat;Tomatensalat|Salade du berger;Salade de tomates;Salade de concombre|Ensalada del pastor;Ensalada de tomate;Ensalada de pepino|Insalata del pastore;Insalata di pomodori|Salada do pastor;Vinagrete;Salada de tomate
mevsim_salata|Grüner Salat mit Öl;Gemischter Salat;Beilagensalat|Salade verte assaisonnée;Salade composée;Salade vinaigrette;Crudités|Ensalada verde con aceite;Ensalada mixta|Insalata condita;Insalata mista con olio|Salada verde com azeite;Salada mista;Salada temperada
sezar_salata|Caesar Salad mit Hähnchen;Caesar Salad|Salade César au poulet;Salade César|Ensalada César con pollo;Ensalada César|Caesar salad con pollo;Caesar salad;Insalata di pollo|Salada Caesar com frango;Salada Caesar
ton_salata|Thunfischsalat|Salade au thon;Salade niçoise|Ensalada de atún|Insalata di tonno;Insalata con tonno|Salada de atum
greek_salad|Griechischer Salat|Salade grecque|Ensalada griega|Insalata greca|Salada grega
kisir|Kisir (Bulgursalat);Bulgursalat;Taboulé;Couscoussalat|Kisir (salade de boulgour);Taboulé|Kisir (ensalada de bulgur);Tabulé|Kisir (insalata di bulgur);Tabulè|Kisir (salada de triguilho);Tabule
patates_salatasi|Kartoffelsalat|Salade de pommes de terre|Ensalada de patata;Ensalada de papa|Insalata di patate|Salada de batata;Maionese de batata
rus_salatasi|Russischer Salat|Salade russe;Macédoine|Ensaladilla rusa;Ensalada rusa|Insalata russa|Salada russa
cacik|Cacik (Joghurt & Gurke);Zaziki;Tzatziki|Cacik (yaourt et concombre);Tzatziki|Cacik (yogur y pepino);Tzatziki|Cacik (yogurt e cetriolo);Tzatziki|Cacik (iogurte e pepino);Tzatziki
haydari|Haydari (Joghurt-Dip);Kräuterquark|Haydari (sauce au yaourt)|Haydari (salsa de yogur);Salsa de yogur|Haydari (salsa allo yogurt);Salsa allo yogurt|Haydari (pasta de iogurte);Molho de iogurte
ayran|Ayran;Buttermilch|Ayran;Lait ribot|Ayran|Ayran|Ayran
baklava|Baklava|Baklava|Baklava|Baklava|Baklava
kunefe|Künefe|Künefe;Knafeh|Künefe;Kunafa|Künefe|Künefe
sutlac|Milchreis|Riz au lait|Arroz con leche|Budino di riso;Riso al latte|Arroz-doce;Arroz doce
kazandibi|Milchpudding;Pudding;Grießbrei|Flan au lait;Crème dessert;Flan|Natillas;Flan;Pudin de leche|Budino al latte;Budino;Panna cotta|Pudim de leite;Pudim
revani|Grießkuchen|Gâteau de semoule|Bizcocho de sémola|Torta di semolino|Bolo de semolina;Bolo de fubá
lokma|Frittierte Teigbällchen in Sirup|Beignets au sirop|Buñuelos en almíbar;Churros;Buñuelos|Frittelle allo sciroppo;Frittelle;Struffoli|Bolinho frito em calda;Bolinho de chuva;Churros
asure|Asure (Noahs Pudding)|Asure (pudding de Noé)|Asure (pudin de Noé)|Asure (budino di Noè)|Asure (pudim de Noé)
turk_kahvaltisi|Türkischer Frühstücksteller|Assiette petit-déjeuner turc|Plato de desayuno turco|Piatto colazione turca|Prato de café da manhã turco
tost_kasarli|Käsetoast;Toast mit Käse|Croque-monsieur au fromage;Croque-monsieur;Croque monsieur|Sándwich mixto de queso;Sándwich de queso;Sándwich mixto|Toast al formaggio;Toast|Misto-quente;Queijo quente;Misto quente
sandvic|Hähnchen-Sandwich;Sandwich;Belegtes Brötchen|Sandwich au poulet;Sandwich|Sándwich de pollo;Sándwich;Bocadillo;Bocadillo de pollo|Panino al pollo;Panino;Tramezzino|Sanduíche de frango;Sanduíche;Sanduíche natural
kumpir|Kumpir (gefüllte Ofenkartoffel);Gefüllte Ofenkartoffel|Kumpir (pomme de terre garnie)|Kumpir (patata rellena);Patata rellena|Kumpir (patata ripiena);Patata ripiena|Kumpir (batata recheada);Batata recheada
sushi|Sushi|Sushi;Maki|Sushi;Maki|Sushi|Sushi;Sashimi
ramen|Ramen;Nudelsuppe|Ramen;Soupe de nouilles;Nouilles|Ramen;Sopa de fideos|Ramen;Noodles|Ramen;Lámen;Miojo
fried_rice|Gebratener Reis|Riz cantonais;Riz sauté|Arroz frito;Arroz tres delicias|Riso alla cantonese;Riso fritto|Arroz frito;Arroz à grega;Yakimeshi
stir_fry|Hähnchen-Gemüse-Wok;Hähnchen mit Gemüse;Wok|Poulet sauté aux légumes;Wok de poulet;Wok|Salteado de pollo y verduras;Pollo con verduras;Wok de pollo|Pollo saltato con verdure;Pollo con verdure;Wok di pollo|Frango xadrez;Frango com legumes;Yakisoba
chicken_curry|Hähnchencurry;Chicken Curry|Poulet au curry;Curry de poulet|Pollo al curry|Pollo al curry|Frango ao curry;Curry de frango;Frango com curry
pasta_creamy|Nudeln in Sahnesauce;Nudeln Carbonara|Pâtes à la crème;Pâtes carbonara;Pâtes à la carbonara|Pasta con nata;Espaguetis a la carbonara;Pasta carbonara|Pasta alla panna;Pasta alla carbonara;Carbonara|Macarrão ao molho branco;Macarrão à carbonara;Estrogonofe
pasta_tomato|Nudeln mit Tomatensauce;Nudeln mit Tomatensoße|Pâtes à la sauce tomate;Pâtes sauce tomate|Pasta con tomate;Macarrones con tomate;Pasta con salsa de tomate|Pasta al pomodoro;Pasta al sugo;Spaghetti al pomodoro|Macarrão ao sugo;Macarrão com molho de tomate
taco|Tacos;Taco|Tacos;Taco|Tacos;Taco|Tacos;Taco|Tacos;Taco
burrito|Burrito|Burrito|Burrito|Burrito|Burrito
hotdog|Hotdog;Hot Dog|Hot-dog;Hot dog|Perrito caliente;Hot dog|Hot dog|Cachorro-quente;Cachorro quente;Hot dog
falafel|Falafel|Falafel;Falafels|Falafel;Faláfel|Falafel|Falafel
overnight_oats|Porridge mit Milch und Banane;Porridge;Haferbrei;Overnight Oats|Porridge au lait et à la banane;Porridge|Gachas de avena con leche y plátano;Porridge;Gachas de avena;Gachas|Porridge con latte e banana;Porridge|Mingau de aveia com leite e banana;Mingau de aveia;Mingau
fruit_salad|Obstsalat;Obst|Salade de fruits;Fruits;Fruit|Macedonia de frutas;Ensalada de frutas;Fruta;Frutas|Macedonia di frutta;Macedonia;Frutta;Frutto|Salada de frutas;Fruta;Frutas
smoothie|Bananen-Smoothie;Smoothie;Bananenmilch|Smoothie à la banane;Smoothie;Milkshake|Batido de plátano;Batido;Smoothie;Licuado|Frullato di banana;Frullato;Smoothie|Vitamina de banana;Smoothie;Vitamina
latte|Latte macchiato;Milchkaffee;Kaffee mit Milch;Cappuccino|Café au lait;Latte;Cappuccino|Café con leche;Cortado;Capuchino|Caffellatte;Latte macchiato;Cappuccino|Café com leite;Capuccino;Pingado;Latte
acai_yogurt_bowl|Joghurt-Bowl mit Granola;Joghurt mit Müsli|Bol de yaourt au granola;Yaourt granola|Bol de yogur con granola;Yogur con granola|Bowl di yogurt con granola;Yogurt con granola|Tigela de iogurte com granola;Açaí na tigela
avocado_toast|Avocado-Toast mit Ei;Avocadobrot|Toast à l'avocat et à l'œuf;Avocado toast|Tostada de aguacate con huevo;Tostada de aguacate|Toast con avocado e uovo;Avocado toast|Torrada de abacate com ovo
fish_chips|Fish and Chips;Backfisch mit Pommes|Fish and chips;Poisson frites|Pescado con patatas fritas;Fish and chips|Fish and chips;Pesce e patatine|Peixe com batata frita;Fish and chips
kokorec|Kokorec (gegrillte Innereien im Brot)|Kokorec (abats grillés en sandwich)|Kokorec (bocadillo de casquería)|Kokorec (panino con frattaglie);Panino con milza|Kokorec (sanduíche de miúdos)
midye_dolma|Gefüllte Muscheln;Muscheln|Moules farcies;Moules|Mejillones rellenos;Mejillones|Cozze ripiene;Cozze|Mexilhões recheados;Mexilhão
`;
const COLS: ExtraLang[] = ['de', 'fr', 'es', 'it', 'pt'];
export const foodRows = lazy(() => TABLE.trim().split('\n').map((line) => line.split('|')));
/** id → görünen ad ve diğer yazılışlar */
export const FOOD_NAMES_INTL = lazyRecord(Object.fromEntries(COLS.map((l, i) => [l, () => Object.fromEntries(foodRows().map((r) => [r[0], r[i + 1].split(';')]))])) as Record<ExtraLang, () => Record<string, string[]>>);
