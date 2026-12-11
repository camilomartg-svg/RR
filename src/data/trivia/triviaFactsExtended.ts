import { TriviaQuestion } from './triviaFacts';

function seededPickDistractors(
  correct: string,
  pool: string[],
  seed: number,
  count = 3
): string[] {
  const candidates = Array.from(new Set(pool.filter((item) => item !== correct)));
  const picked: string[] = [];
  let s = seed + 23;
  while (picked.length < count && candidates.length > 0) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const idx = s % candidates.length;
    picked.push(candidates.splice(idx, 1)[0]);
  }
  return picked;
}

function buildMcq(
  id: string,
  question: string,
  correct: string,
  distractors: string[],
  category: string,
  seed: number
): TriviaQuestion {
  const options = [correct, ...distractors.slice(0, 3)];
  let s = seed + 47;
  for (let i = options.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const j = s % (i + 1);
    [options[i], options[j]] = [options[j], options[i]];
  }
  return {
    id,
    question,
    options,
    answerIndex: options.indexOf(correct),
    category,
  };
}

// 136 Reverse Capital -> Country pairs (excluding capitals identical to country name)
const CAPITAL_TO_COUNTRY: Array<[string, string]> = [
  ['Madrid', 'España'], ['París', 'Francia'], ['Roma', 'Italia'], ['Berlín', 'Alemania'],
  ['Lisboa', 'Portugal'], ['Londres', 'Reino Unido'], ['Dublín', 'Irlanda'], ['Bruselas', 'Bélgica'],
  ['Ámsterdam', 'Países Bajos'], ['Berna', 'Suiza'], ['Viena', 'Austria'], ['Varsovia', 'Polonia'],
  ['Atenas', 'Grecia'], ['Estocolmo', 'Suecia'], ['Oslo', 'Noruega'], ['Copenhague', 'Dinamarca'],
  ['Helsinki', 'Finlandia'], ['Reikiavik', 'Islandia'], ['Praga', 'República Checa'], ['Budapest', 'Hungría'],
  ['Bucarest', 'Rumanía'], ['Sofía', 'Bulgaria'], ['Zagreb', 'Croacia'], ['Belgrado', 'Serbia'],
  ['Bratislava', 'Eslovaquia'], ['Liubliana', 'Eslovenia'], ['Kiev', 'Ucrania'], ['Moscú', 'Rusia'],
  ['Ankara', 'Turquía'], ['Washington D. C.', 'Estados Unidos'], ['Ottawa', 'Canadá'],
  ['Belmopán', 'Belice'], ['Tegucigalpa', 'Honduras'], ['San Salvador', 'El Salvador'],
  ['Managua', 'Nicaragua'], ['San José', 'Costa Rica'], ['La Habana', 'Cuba'],
  ['Santo Domingo', 'República Dominicana'], ['Kingston', 'Jamaica'], ['Puerto Príncipe', 'Haití'],
  ['Bogotá', 'Colombia'], ['Caracas', 'Venezuela'], ['Quito', 'Ecuador'], ['Lima', 'Perú'],
  ['Sucre', 'Bolivia'], ['Santiago', 'Chile'], ['Buenos Aires', 'Argentina'], ['Montevideo', 'Uruguay'],
  ['Asunción', 'Paraguay'], ['Brasilia', 'Brasil'], ['Tokio', 'Japón'], ['Pekín', 'China'],
  ['Seúl', 'Corea del Sur'], ['Pionyang', 'Corea del Norte'], ['Nueva Delhi', 'India'],
  ['Bangkok', 'Tailandia'], ['Hanói', 'Vietnam'], ['Yakarta', 'Indonesia'], ['Manila', 'Filipinas'],
  ['Kuala Lumpur', 'Malasia'], ['Islamabad', 'Pakistán'], ['Daca', 'Bangladés'],
  ['Teherán', 'Irán'], ['Bagdad', 'Irak'], ['Riad', 'Arabia Saudita'], ['Jerusalén', 'Israel'],
  ['Amán', 'Jordania'], ['Beirut', 'Líbano'], ['Damasco', 'Siria'], ['El Cairo', 'Egipto'],
  ['Rabat', 'Marruecos'], ['Argel', 'Argelia'], ['Trípoli', 'Libia'], ['Abuya', 'Nigeria'],
  ['Nairobi', 'Kenia'], ['Adís Abeba', 'Etiopía'], ['Acra', 'Ghana'], ['Dakar', 'Senegal'],
  ['Pretoria', 'Sudáfrica'], ['Luanda', 'Angola'], ['Dodoma', 'Tanzania'], ['Camberra', 'Australia'],
  ['Wellington', 'Nueva Zelanda'], ['Suva', 'Fiyi'], ['Tallin', 'Estonia'], ['Riga', 'Letonia'],
  ['Vilna', 'Lituania'], ['Minsk', 'Bielorrusia'], ['Chisináu', 'Moldavia'], ['Tiflis', 'Georgia'],
  ['Ereván', 'Armenia'], ['Bakú', 'Azerbaiyán'], ['Astaná', 'Kazajistán'], ['Taskent', 'Uzbekistán'],
  ['Ulán Bator', 'Mongolia'], ['Katmandú', 'Nepal'], ['Naipyidó', 'Birmania'], ['Nom Pen', 'Camboya'],
  ['Vientián', 'Laos'], ['Kabul', 'Afganistán'], ['Mascate', 'Omán'], ['Doha', 'Catar'],
  ['Abu Dabi', 'Emiratos Árabes Unidos'], ['Nasáu', 'Bahamas'], ['Bridgetown', 'Barbados'],
  ['Puerto España', 'Trinidad y Tobago'], ['Paramaribo', 'Surinam'], ['Georgetown', 'Guyana'],
  ['Antananarivo', 'Madagascar'], ['Maputo', 'Mozambique'], ['Harare', 'Zimbabue'], ['Lusaka', 'Zambia'],
  ['Windhoek', 'Namibia'], ['Gaborone', 'Botsuana'], ['Yaundé', 'Camerún'], ['Yamusukro', 'Costa de Marfil'],
  ['Kampala', 'Uganda'], ['Kigali', 'Ruanda'], ['Jartum', 'Sudán'], ['Mogadiscio', 'Somalia'],
  ['Tirana', 'Albania'], ['Sarajevo', 'Bosnia y Herzegovina'], ['Skopie', 'Macedonia del Norte'],
  ['Podgorica', 'Montenegro'], ['La Valeta', 'Malta'], ['Nicosia', 'Chipre'], ['Vaduz', 'Liechtenstein'],
  ['Puerto Moresby', 'Papúa Nueva Guinea'], ['Apia', 'Samoa'], ['Nukualofa', 'Tonga'],
  ['Timbu', 'Bután'], ['Malé', 'Maldivas'], ['Biskek', 'Kirguistán'], ['Dusambé', 'Tayikistán'],
  ['Asjabad', 'Turkmenistán'], ['Saná', 'Yemen'],
];

// 65 Traditional World Dishes -> Country of origin
const WORLD_DISHES: Array<[string, string]> = [
  ['Paella valenciana', 'España'], ['Ceviche clásico', 'Perú'], ['Ramen', 'Japón'],
  ['Kimchi', 'Corea del Sur'], ['Pad Thai', 'Tailandia'], ['Poutine', 'Canadá'],
  ['Feijoada', 'Brasil'], ['Asado rioplatense', 'Argentina'], ['Bandeja paisa', 'Colombia'],
  ['Arepas pabellón criollo', 'Venezuela'], ['Mole poblano', 'México'], ['Pupusas', 'El Salvador'],
  ['Gallo pinto', 'Costa Rica'], ['Ropa vieja', 'Cuba'], ['Mofongo', 'Puerto Rico'],
  ['Tiramisú', 'Italia'], ['Risotto alla milanese', 'Italia'], ['Ratatouille', 'Francia'],
  ['Bouillabaisse', 'Francia'], ['Bacalhau à Brás', 'Portugal'], ['Pastéis de nata', 'Portugal'],
  ['Fish and chips', 'Reino Unido'], ['Haggis', 'Escocia'], ['Shepherd’s pie', 'Reino Unido'],
  ['Irish stew', 'Irlanda'], ['Moules-frites', 'Bélgica'], ['Fondue de queso', 'Suiza'],
  ['Wiener Schnitzel', 'Austria'], ['Currywurst', 'Alemania'], ['Sauerbraten', 'Alemania'],
  ['Pierogi', 'Polonia'], ['Goulash', 'Hungría'], ['Moussaka', 'Grecia'],
  ['Tzatziki', 'Grecia'], ['Baklava otomano', 'Turquía'], ['Kebab döner', 'Turquía'],
  ['Borscht', 'Ucrania'], ['Pelmeni', 'Rusia'], ['Smörgåsbord', 'Suecia'],
  ['Smørrebrød', 'Dinamarca'], ['Couscous magrebí', 'Marruecos'], ['Tajín', 'Marruecos'],
  ['Koshari', 'Egipto'], ['Injera con doro wat', 'Etiopía'], ['Jollof rice', 'África Occidental'],
  ['Biryani', 'India'], ['Pollo Tikka Masala', 'Reino Unido'], ['Samosa', 'India'],
  ['Pato laqueado de Pekín', 'China'], ['Dim sum cantonés', 'China'], ['Nasi Goreng', 'Indonesia'],
  ['Rendang', 'Indonesia'], ['Adobo filipino', 'Filipinas'], ['Laksa', 'Malasia'],
  ['Bánh mì', 'Vietnam'], ['Bibimbap', 'Corea del Sur'], ['Tempura', 'Japón'],
  ['Okonomiyaki', 'Japón'], ['Chivito', 'Uruguay'], ['Sopa paraguaya', 'Paraguay'],
  ['Empanada salteña', 'Argentina'], ['Curanto chilote', 'Chile'], ['Encebollado', 'Ecuador'],
  ['Salteñas', 'Bolivia'], ['Pavlova', 'Nueva Zelanda y Australia'],
];

// 65 Famous Films -> Director
const FILM_DIRECTORS: Array<[string, string]> = [
  ['Parque Jurásico', 'Steven Spielberg'],
  ['La lista de Schindler', 'Steven Spielberg'],
  ['E.T., el extraterrestre', 'Steven Spielberg'],
  ['Pulp Fiction', 'Quentin Tarantino'],
  ['Bastardos sin gloria', 'Quentin Tarantino'],
  ['Kill Bill', 'Quentin Tarantino'],
  ['El origen (Inception)', 'Christopher Nolan'],
  ['Interestelar', 'Christopher Nolan'],
  ['Oppenheimer', 'Christopher Nolan'],
  ['El caballero oscuro', 'Christopher Nolan'],
  ['Taxi Driver', 'Martin Scorsese'],
  ['Buenos muchachos (Goodfellas)', 'Martin Scorsese'],
  ['El lobo de Wall Street', 'Martin Scorsese'],
  ['Blade Runner', 'Ridley Scott'],
  ['Gladiador', 'Ridley Scott'],
  ['Alien, el octavo pasajero', 'Ridley Scott'],
  ['Titanic', 'James Cameron'],
  ['Avatar', 'James Cameron'],
  ['Terminator 2: el juicio final', 'James Cameron'],
  ['Star Wars: Una nueva esperanza', 'George Lucas'],
  ['La naranja mecánica', 'Stanley Kubrick'],
  ['Full Metal Jacket', 'Stanley Kubrick'],
  ['Los siete samuráis', 'Akira Kurosawa'],
  ['Rashomon', 'Akira Kurosawa'],
  ['Mi vecino Totoro', 'Hayao Miyazaki'],
  ['La princesa Mononoke', 'Hayao Miyazaki'],
  ['La dolce vita', 'Federico Fellini'],
  ['Ocho y medio (8½)', 'Federico Fellini'],
  ['El séptimo sello', 'Ingmar Bergman'],
  ['Persona', 'Ingmar Bergman'],
  ['Los 400 golpes', 'François Truffaut'],
  ['Al final de la escapada', 'Jean-Luc Godard'],
  ['El gran hotel Budapest', 'Wes Anderson'],
  ['Moonrise Kingdom', 'Wes Anderson'],
  ['El club de la pelea', 'David Fincher'],
  ['Se7en (Los siete pecados capitales)', 'David Fincher'],
  ['La red social', 'David Fincher'],
  ['Forrest Gump', 'Robert Zemeckis'],
  ['Volver al futuro', 'Robert Zemeckis'],
  ['El silencio de los inocentes', 'Jonathan Demme'],
  ['El resplandor', 'Stanley Kubrick'],
  ['Amores perros', 'Alejandro González Iñárritu'],
  ['Birdman', 'Alejandro González Iñárritu'],
  ['El renacido', 'Alejandro González Iñárritu'],
  ['El secreto de sus ojos', 'Juan José Campanella'],
  ['Relatos salvajes', 'Damián Szifron'],
  ['Ciudad de Dios', 'Fernando Meirelles'],
  ['Hable con ella', 'Pedro Almodóvar'],
  ['Dolor y gloria', 'Pedro Almodóvar'],
  ['Mar adentro', 'Alejandro Amenábar'],
  ['Los otros', 'Alejandro Amenábar'],
  ['El ángel exterminador', 'Luis Buñuel'],
  ['Un perro andaluz', 'Luis Buñuel'],
  ['El pianista', 'Roman Polanski'],
  ['Cinema Paradiso', 'Giuseppe Tornatore'],
  ['La vida es bella', 'Roberto Benigni'],
  ['Whiplash', 'Damien Chazelle'],
  ['La La Land', 'Damien Chazelle'],
  ['Dune (2021)', 'Denis Villeneuve'],
  ['La llegada (Arrival)', 'Denis Villeneuve'],
  ['Mad Max: Furia en el camino', 'George Miller'],
  ['El joven manos de tijera', 'Tim Burton'],
  ['El extraño mundo de Jack (historia y producción)', 'Tim Burton'],
  ['Tiempos modernos', 'Charles Chaplin'],
  ['El gran dictador', 'Charles Chaplin'],
];

// 65 Famous Musical Works / Operas / Albums -> Composer / Artist
const MUSICAL_WORKS: Array<[string, string]> = [
  ['Claro de luna (Sonata n.º 14)', 'Ludwig van Beethoven'],
  ['Quinta Sinfonía en do menor', 'Ludwig van Beethoven'],
  ['Pequeña serenata nocturna', 'Wolfgang Amadeus Mozart'],
  ['Réquiem en re menor', 'Wolfgang Amadeus Mozart'],
  ['Las bodas de Fígaro', 'Wolfgang Amadeus Mozart'],
  ['Tocata y fuga en re menor', 'Johann Sebastian Bach'],
  ['El clave bien temperado', 'Johann Sebastian Bach'],
  ['El Mesías (Aleluya)', 'Georg Friedrich Händel'],
  ['El barbero de Sevilla', 'Gioachino Rossini'],
  ['Guillermo Tell (Obertura)', 'Gioachino Rossini'],
  ['La Bohème', 'Giacomo Puccini'],
  ['Turandot (Nessun dorma)', 'Giacomo Puccini'],
  ['Madama Butterfly', 'Giacomo Puccini'],
  ['La cabalgata de las valquirias', 'Richard Wagner'],
  ['Bolero', 'Maurice Ravel'],
  ['Claro de luna (Suite bergamasque)', 'Claude Debussy'],
  ['El mar (La Mer)', 'Claude Debussy'],
  ['La consagración de la primavera', 'Ígor Stravinski'],
  ['El pájaro de fuego', 'Ígor Stravinski'],
  ['Pedro y el lobo', 'Serguéi Prokófiev'],
  ['Cuadros de una exposición', 'Modest Músorgski'],
  ['Danzas húngaras', 'Johannes Brahms'],
  ['Sinfonía del Nuevo Mundo', 'Antonín Dvořák'],
  ['Peer Gynt (En la gruta del rey de la montaña)', 'Edvard Grieg'],
  ['El Danubio azul', 'Johann Strauss II'],
  ['Concierto de Aranjuez', 'Joaquín Rodrigo'],
  ['Carmina Burana', 'Carl Orff'],
  ['Rhapsody in Blue', 'George Gershwin'],
  ['Libertango', 'Ástor Piazzolla'],
  ['Adiós Nonino', 'Ástor Piazzolla'],
  ['The Dark Side of the Moon', 'Pink Floyd'],
  ['The Wall', 'Pink Floyd'],
  ['Led Zeppelin IV (Stairway to Heaven)', 'Led Zeppelin'],
  ['Kind of Blue', 'Miles Davis'],
  ['A Love Supreme', 'John Coltrane'],
  ['Imagine (álbum y canción)', 'John Lennon'],
  ['Purple Rain', 'Prince'],
  ['Rumours', 'Fleetwood Mac'],
  ['Nevermind', 'Nirvana'],
  ['OK Computer', 'Radiohead'],
  ['Hotel California', 'Eagles'],
  ['Back in Black', 'AC/DC'],
  ['Master of Puppets', 'Metallica'],
  ['Appetite for Destruction', 'Guns N’ Roses'],
  ['The Joshua Tree', 'U2'],
  ['Legend (No Woman, No Cry)', 'Bob Marley'],
  ['Blonde on Blonde', 'Bob Dylan'],
  ['Songs in the Key of Life', 'Stevie Wonder'],
  ['What’s Going On', 'Marvin Gaye'],
  ['Back to Black', 'Amy Winehouse'],
  ['21 (Rolling in the Deep)', 'Adele'],
  ['Soda Stereo: Canción Animal', 'Soda Stereo'],
  ['Clics Modernos', 'Charly García'],
  ['El amor después del amor', 'Fito Páez'],
  ['Bocanada', 'Gustavo Cerati'],
  ['Buena Vista Social Club (producción)', 'Ry Cooder y músicos cubanos'],
  ['El mal querer', 'Rosalía'],
  ['Pies descalzos', 'Shakira'],
  ['Ojalá (nueva trova cubana)', 'Silvio Rodríguez'],
  ['Mediterráneo', 'Joan Manuel Serrat'],
  ['19 días y 500 noches', 'Joaquín Sabina'],
  ['Bésame mucho', 'Consuelo Velázquez'],
  ['Gracias a la vida', 'Violeta Parra'],
  ['Alfonsina y el mar (música)', 'Ariel Ramírez'],
  ['Garota de Ipanema (música)', 'Antônio Carlos Jobim'],
];

// 65 Additional Literary Works -> Author (distinct from triviaFacts.ts)
const LITERATURE_EXTENDED: Array<[string, string]> = [
  ['Anna Karénina', 'León Tolstói'],
  ['Los hermanos Karamázov', 'Fiódor Dostoyevski'],
  ['El idiota', 'Fiódor Dostoyevski'],
  ['Otelo', 'William Shakespeare'],
  ['El rey Lear', 'William Shakespeare'],
  ['Sueño de una noche de verano', 'William Shakespeare'],
  ['El mercader de Venecia', 'William Shakespeare'],
  ['El extranjero', 'Albert Camus'],
  ['La peste', 'Albert Camus'],
  ['La náusea', 'Jean-Paul Sartre'],
  ['El segundo sexo', 'Simone de Beauvoir'],
  ['Lolita', 'Vladimir Nabokov'],
  ['El guardián entre el centeno', 'J. D. Salinger'],
  ['Matar a un ruiseñor', 'Harper Lee'],
  ['Las uvas de la ira', 'John Steinbeck'],
  ['De ratones y hombres', 'John Steinbeck'],
  ['Por quién doblan las campanas', 'Ernest Hemingway'],
  ['El ruido y la furia', 'William Faulkner'],
  ['Beloved', 'Toni Morrison'],
  ['Al faro', 'Virginia Woolf'],
  ['La señora Dalloway', 'Virginia Woolf'],
  ['Sentido y sensibilidad', 'Jane Austen'],
  ['Grandes esperanzas', 'Charles Dickens'],
  ['Oliver Twist', 'Charles Dickens'],
  ['Cuento de Navidad', 'Charles Dickens'],
  ['Historia de dos ciudades', 'Charles Dickens'],
  ['Robinson Crusoe', 'Daniel Defoe'],
  ['La guerra de los mundos', 'H. G. Wells'],
  ['El hombre invisible', 'H. G. Wells'],
  ['Rebelión en la granja', 'George Orwell'],
  ['Crónicas marcianas', 'Ray Bradbury'],
  ['Fundación', 'Isaac Asimov'],
  ['Yo, robot', 'Isaac Asimov'],
  ['Dune', 'Frank Herbert'],
  ['Neuromante', 'William Gibson'],
  ['2001: Una odisea espacial (novela)', 'Arthur C. Clarke'],
  ['El cuento de la criada', 'Margaret Atwood'],
  ['Tokio blues (Norwegian Wood)', 'Haruki Murakami'],
  ['Kafka en la orilla', 'Haruki Murakami'],
  ['La insoportable levedad del ser', 'Milan Kundera'],
  ['Siddhartha', 'Hermann Hesse'],
  ['El lobo estepario', 'Hermann Hesse'],
  ['La montaña mágica', 'Thomas Mann'],
  ['El perfume', 'Patrick Süskind'],
  ['La historia interminable', 'Michael Ende'],
  ['Momo', 'Michael Ende'],
  ['Las ciudades invisibles', 'Italo Calvino'],
  ['El barón rampante', 'Italo Calvino'],
  ['El Aleph', 'Jorge Luis Borges'],
  ['Bestiario', 'Julio Cortázar'],
  ['El llano en llamas', 'Juan Rulfo'],
  ['Como agua para chocolate', 'Laura Esquivel'],
  ['La muerte de Artemio Cruz', 'Carlos Fuentes'],
  ['El laberinto de la soledad', 'Octavio Paz'],
  ['Los detectives salvajes', 'Roberto Bolaño'],
  ['2666', 'Roberto Bolaño'],
  ['La tregua', 'Mario Benedetti'],
  ['Las venas abiertas de América Latina', 'Eduardo Galeano'],
  ['La fiesta del Chivo', 'Mario Vargas Llosa'],
  ['Doña Bárbara', 'Rómulo Gallegos'],
  ['La vorágine', 'José Eustasio Rivera'],
  ['María (novela romántica colombiana)', 'Jorge Isaacs'],
  ['La Regenta', 'Leopoldo Alas «Clarín»'],
  ['Niebla', 'Miguel de Unamuno'],
  ['La colmena', 'Camilo José Cela'],
];

// 50 Additional Artworks & Iconic Sculptures -> Artist
const ARTWORKS_EXTENDED: Array<[string, string]> = [
  ['La primavera', 'Sandro Botticelli'],
  ['El hombre de Vitruvio', 'Leonardo da Vinci'],
  ['La dama del armiño', 'Leonardo da Vinci'],
  ['El juicio final (Capilla Sixtina)', 'Miguel Ángel'],
  ['El Moisés (escultura)', 'Miguel Ángel'],
  ['La Venus de Urbino', 'Tiziano'],
  ['La vocación de San Mateo', 'Caravaggio'],
  ['Judit y Holofernes (barroco)', 'Artemisia Gentileschi'],
  ['El caballero de la mano en el pecho', 'El Greco'],
  ['El entierro del conde de Orgaz', 'El Greco'],
  ['La rendición de Breda (Las lanzas)', 'Diego Velázquez'],
  ['La maja desnuda', 'Francisco de Goya'],
  ['Los fusilamientos de la Moncloa', 'Francisco de Goya'],
  ['Paseo a orillas del mar', 'Joaquín Sorolla'],
  ['La lechera', 'Johannes Vermeer'],
  ['Lección de anatomía del Dr. Nicolaes Tulp', 'Rembrandt'],
  ['El caminante sobre el mar de nubes', 'Caspar David Friedrich'],
  ['Lluvia, vapor y velocidad', 'J. M. W. Turner'],
  ['El ángelus', 'Jean-François Millet'],
  ['Olympia', 'Édouard Manet'],
  ['Un bar del Folies-Bergère', 'Édouard Manet'],
  ['Tarde de domingo en la isla de la Grande Jatte', 'Georges Seurat'],
  ['La habitación en Arlés', 'Vincent van Gogh'],
  ['Terraza de café por la noche', 'Vincent van Gogh'],
  ['¿De dónde venimos? ¿Quiénes somos? ¿Adónde vamos?', 'Paul Gauguin'],
  ['La danza (1910)', 'Henri Matisse'],
  ['La alegría de vivir', 'Henri Matisse'],
  ['Retrato de Adele Bloch-Bauer I', 'Gustav Klimt'],
  ['El viejo guitarrista ciego', 'Pablo Picasso'],
  ['La tentación de San Antonio', 'Salvador Dalí'],
  ['La granja', 'Joan Miró'],
  ['Los amantes (rostros cubiertos)', 'René Magritte'],
  ['Autorretrato con collar de espinas y colibrí', 'Frida Kahlo'],
  ['Sueño de una tarde dominical en la Alameda Central', 'Diego Rivera'],
  ['Mona Lisa a los doce años', 'Fernando Botero'],
  ['El pájaro en el espacio', 'Constantin Brâncuși'],
  ['La fuente (urinario ready-made)', 'Marcel Duchamp'],
  ['Desnudo bajando una escalera n.º 2', 'Marcel Duchamp'],
  ['Número 5, 1948 (dripping)', 'Jackson Pollock'],
  ['No. 61 (Rust and Blue)', 'Mark Rothko'],
  ['Whaam!', 'Roy Lichtenstein'],
  ['Niña con globo', 'Banksy'],
  ['Calabazas con lunares (Infinity Rooms)', 'Yayoi Kusama'],
  ['Maman (araña gigante)', 'Louise Bourgeois'],
  ['La persistencia del tiempo (escultura blanda)', 'Salvador Dalí'],
  ['El columpio (rococó)', 'Jean-Honoré Fragonard'],
  ['La muerte de Marat', 'Jacques-Louis David'],
  ['El baño turco', 'Jean-Auguste-Dominique Ingres'],
  ['Ofelia (prerrafaelita)', 'John Everett Millais'],
  ['El beso (escultura en mármol)', 'Auguste Rodin'],
];

// 65 Inventions & Scientific Discoveries -> Inventor / Scientist
const INVENTIONS_DISCOVERIES: Array<[string, string]> = [
  ['el pararrayos', 'Benjamin Franklin'],
  ['el fonógrafo', 'Thomas Edison'],
  ['la radiactividad del polonio y el radio', 'Marie y Pierre Curie'],
  ['el efecto fotoeléctrico (explicación cuántica)', 'Albert Einstein'],
  ['la constante de Planck y la teoría cuántica', 'Max Planck'],
  ['el principio de incertidumbre en mecánica cuántica', 'Werner Heisenberg'],
  ['la ecuación de onda cuántica', 'Erwin Schrödinger'],
  ['el modelo atómico con niveles cuantizados de energía', 'Niels Bohr'],
  ['el núcleo atómico mediante la lámina de oro', 'Ernest Rutherford'],
  ['el electrón en 1897', 'J. J. Thomson'],
  ['la inducción electromagnética', 'Michael Faraday'],
  ['las ecuaciones unificadas del electromagnetismo', 'James Clerk Maxwell'],
  ['las ondas de radio experimentalmente', 'Heinrich Hertz'],
  ['el telescopio reflector con espejo', 'Isaac Newton'],
  ['las leyes del movimiento planetario elíptico', 'Johannes Kepler'],
  ['el modelo heliocéntrico moderno en 1543', 'Nicolás Copérnico'],
  ['la expansión del universo mediante galaxias lejanas', 'Edwin Hubble'],
  ['la radiación de los agujeros negros', 'Stephen Hawking'],
  ['el cálculo de trayectorias orbitales para el proyecto Mercury y Apolo', 'Katherine Johnson'],
  ['las leyes de la herencia genética con guisantes', 'Gregor Mendel'],
  ['la vacuna antipoliomielítica inactivada en 1955', 'Jonas Salk'],
  ['el bacilo causante de la tuberculosis', 'Robert Koch'],
  ['los microorganismos con microscopios simples en el siglo XVII', 'Antonie van Leeuwenhoek'],
  ['la célula observando corcho al microscopio en 1665', 'Robert Hooke'],
  ['el sistema de clasificación binomial de especies', 'Carlos Linneo'],
  ['la fotografía de difracción de rayos X (Foto 51) del ADN', 'Rosalind Franklin'],
  ['la edición genética CRISPR-Cas9 (Premio Nobel 2020)', 'Emmanuelle Charpentier y Jennifer Doudna'],
  ['la clonación de la oveja Dolly en 1996', 'Ian Wilmut y Keith Campbell'],
  ['el estetoscopio en 1816', 'René Laennec'],
  ['el termómetro de mercurio y su escala', 'Daniel Gabriel Fahrenheit'],
  ['la escala centígrada de temperatura', 'Anders Celsius'],
  ['el barómetro de mercurio', 'Evangelista Torricelli'],
  ['la prensa hidráulica y la calculadora Pascalina', 'Blaise Pascal'],
  ['la máquina analítica precursora del ordenador', 'Charles Babbage'],
  ['el transistor en Bell Labs (1947)', 'Bardeen, Brattain y Shockley'],
  ['el circuito integrado (microchip)', 'Jack Kilby y Robert Noyce'],
  ['el ratón de computadora (mouse) en los años 60', 'Douglas Engelbart'],
  ['el sistema operativo Linux', 'Linus Torvalds'],
  ['el lenguaje de programación Python', 'Guido van Rossum'],
  ['el lenguaje de programación JavaScript en 1995', 'Brendan Eich'],
  ['el lenguaje de programación C', 'Dennis Ritchie'],
  ['el algoritmo de compresión y arquitectura del televisor electrónico', 'Philo Farnsworth'],
  ['el motor diésel', 'Rudolf Diesel'],
  ['el ascensor con freno de seguridad', 'Elisha Otis'],
  ['la locomotora de vapor "Rocket"', 'George Stephenson'],
  ['el barco de vapor comercial Clermont', 'Robert Fulton'],
  ['el submarino moderno impulsado eléctricamente (1888)', 'Isaac Peral'],
  ['el autogiro, precursor del helicóptero', 'Juan de la Cierva'],
  ['el helicóptero práctico de un solo rotor', 'Ígor Sikorski'],
  ['el globo aerostático de aire caliente en 1783', 'Hermanos Montgolfier'],
  ['el dirigible rígido de estructura metálica', 'Ferdinand von Zeppelin'],
  ['el bolígrafo moderno de tinta viscosa', 'László Bíró'],
  ['el velcro inspirado en frutos de bardana', 'George de Mestral'],
  ['el neumático con cámara de aire', 'John Boyd Dunlop'],
  ['la vulcanización del caucho', 'Charles Goodyear'],
  ['el hormigón armado moderno', 'Joseph Monier'],
  ['el proceso de producción masiva de acero', 'Henry Bessemer'],
  ['la cadena de montaje moderna en automóviles', 'Henry Ford'],
  ['el código QR en Japón en 1994', 'Masahiro Hara (Denso Wave)'],
  ['el marcapasos cardíaco implantable moderno', 'Rune Elmqvist y Åke Senning'],
  ['la fibra óptica práctica para telecomunicaciones', 'Charles K. Kao'],
  ['el láser óptico funcional en 1960', 'Theodore Maiman'],
  ['el primer radar práctico operativo en Reino Unido', 'Robert Watson-Watt'],
  ['la fotografía en color aditiva (demostración de 1861)', 'James Clerk Maxwell'],
  ['el cinematógrafo y los efectos de truco en "Viaje a la Luna"', 'Georges Méliès'],
];

// 60 Demonyms (Gentilicios) -> Place
const DEMONYMS: Array<[string, string]> = [
  ['Buenos Aires (ciudad)', 'Porteño'],
  ['Río de Janeiro', 'Carioca'],
  ['São Paulo', 'Paulista'],
  ['Madrid', 'Madrileño'],
  ['Barcelona', 'Barcelonés'],
  ['Sevilla', 'Sevillano'],
  ['Bilbao', 'Bilbaíno'],
  ['Cádiz', 'Gaditano'],
  ['Huelva', 'Onubense'],
  ['Salamanca', 'Salmantino'],
  ['Valladolid', 'Pucelano / Vallisoletano'],
  ['Oviedo', 'Ovetense'],
  ['Alcalá de Henares', 'Complutense'],
  ['Bogotá', 'Bogotano'],
  ['Medellín', 'Medellinense / Paisa'],
  ['Cali', 'Caleño'],
  ['Lima', 'Limeño'],
  ['Cuzco', 'Cuzqueño'],
  ['Quito', 'Quiteño'],
  ['Guayaquil', 'Guayaquileño'],
  ['Caracas', 'Caraqueño'],
  ['La Paz', 'Paceño'],
  ['Montevideo', 'Montevideano'],
  ['Asunción', 'Asunceno'],
  ['Santiago de Chile', 'Santiaguino'],
  ['Ciudad de México', 'Capitalino / Chilango'],
  ['Guadalajara (México)', 'Tapatío'],
  ['Monterrey', 'Regiomontano'],
  ['Veracruz', 'Jarocho'],
  ['La Habana', 'Habanero'],
  ['San Juan (Puerto Rico)', 'Sanjuanero'],
  ['Costa Rica', 'Costarricense / Tico'],
  ['El Salvador', 'Salvadoreño'],
  ['Guatemala', 'Guatemalteco'],
  ['Honduras', 'Hondureño'],
  ['Nicaragua', 'Nicaragüense'],
  ['Panamá', 'Panameño'],
  ['Uruguay', 'Uruguayo / Oriental'],
  ['Paraguay', 'Paraguayo'],
  ['Brasil', 'Brasileño'],
  ['Países Bajos', 'Neerlandés'],
  ['Suiza', 'Suizo'],
  ['Bélgica', 'Belga'],
  ['Dinamarca', 'Danés'],
  ['Suecia', 'Sueco'],
  ['Noruega', 'Noruego'],
  ['Finlandia', 'Finés / Finlandés'],
  ['Polonia', 'Polaco'],
  ['Grecia', 'Griego / Heleno'],
  ['Chipre', 'Chipriota'],
  ['Malta', 'Maltés'],
  ['Marruecos', 'Marroquí'],
  ['Egipto', 'Egipcio'],
  ['Irán', 'Iraní'],
  ['Irak', 'Iraquí'],
  ['Israel', 'Israelí'],
  ['Japón', 'Japonés / Nipón'],
  ['Corea del Sur', 'Surcoreano'],
  ['Filipinas', 'Filipino'],
  ['Madagascar', 'Malgache'],
];

// 60 Scientific Disciplines (-logía) & Cultural Terms
const DISCIPLINES: Array<[string, string]> = [
  ['los volcanes', 'Vulcanología'],
  ['los terremotos y ondas sísmicas', 'Sismología'],
  ['las rocas y estructura de la Tierra', 'Geología'],
  ['los fósiles y seres vivos extintos', 'Paleontología'],
  ['las civilizaciones pasadas mediante restos materiales', 'Arqueología'],
  ['el origen y evolución cultural y biológica del ser humano', 'Antropología'],
  ['las sociedades y comportamientos colectivos humanos', 'Sociología'],
  ['la mente y el comportamiento humano', 'Psicología'],
  ['el sistema nervioso y el cerebro', 'Neurología'],
  ['el corazón y el aparato circulatorio', 'Cardiología'],
  ['la piel y sus enfermedades', 'Dermatología'],
  ['los ojos y la visión', 'Oftalmología'],
  ['los riñones', 'Nefrología'],
  ['la sangre y los tejidos hematopoyéticos', 'Hematología'],
  ['el cáncer y los tumores', 'Oncología'],
  ['el sistema inmunitario', 'Inmunología'],
  ['los virus', 'Virología'],
  ['las bacterias', 'Bacteriología'],
  ['los peces', 'Ictiología'],
  ['los reptiles y anfibios', 'Herpetología'],
  ['los mamíferos', 'Mastozoología'],
  ['las arañas y otros arácnidos', 'Aracnología'],
  ['las plantas', 'Botánica'],
  ['los animales en general', 'Zoología'],
  ['las relaciones entre los seres vivos y su entorno', 'Ecología'],
  ['los océanos y mares', 'Oceanografía'],
  ['las cuevas y cavernas subterráneas', 'Espeleología'],
  ['las estrellas, planetas y el cosmos', 'Astronomía'],
  ['el origen y evolución del universo', 'Cosmología'],
  ['los relojes y la medición del tiempo', 'Horología'],
  ['el origen e historia de las palabras', 'Etimología'],
  ['los sonidos del habla humana', 'Fonética'],
  ['el significado de las palabras y expresiones', 'Semántica'],
  ['la escritura correcta de un idioma', 'Ortografía'],
  ['los manuscritos y escrituras antiguas', 'Paleografía'],
  ['las monedas y medallas antiguas', 'Numismática'],
  ['los sellos postales', 'Filatelia'],
  ['las banderas y sus símbolos', 'Vexilología'],
  ['los escudos de armas', 'Heráldica'],
  ['los árboles genealógicos y linajes familiares', 'Genealogía'],
  ['el vino y su elaboración', 'Enología'],
  ['los glaciares y masas de hielo', 'Glaciología'],
  ['las aguas continentales (ríos, lagos y acuíferos)', 'Hidrología'],
  ['los lagos y ecosistemas de agua dulce', 'Limnología'],
  ['la edad de los árboles a través de sus anillos', 'Dendrocronología'],
  ['los minerales y cristales naturales', 'Mineralogía'],
  ['los suelos y su composición agrícola', 'Edafología'],
  ['la población humana y su estadística', 'Demografía'],
  ['los mapas y su trazado', 'Cartografía'],
  ['las hormonas y glándulas endocrinas', 'Endocrinología'],
  ['el envejecimiento y la salud de las personas mayores', 'Geriatría'],
  ['el aparato digestivo', 'Gastroenterología'],
  ['los pulmones y las vías respiratorias', 'Neumología'],
  ['los venenos y sustancias tóxicas', 'Toxicología'],
  ['la belleza y el gusto en el arte', 'Estética'],
  ['el conocimiento y sus fundamentos filosóficos', 'Epistemología'],
  ['los principios del razonamiento válido', 'Lógica'],
  ['la moral y el obrar humano', 'Ética'],
  ['las causas y consecuencias de las enfermedades en poblaciones', 'Epidemiología'],
  ['los eclipses, mareas y posiciones de los cuerpos celestes', 'Astrofísica'],
];

// 55 World Rivers, Mountains, Seas & Deserts -> Region / Country
const GEO_FEATURES: Array<[string, string]> = [
  ['el río Misisipi', 'Estados Unidos'],
  ['el río Yangtsé', 'China'],
  ['el río Ganges', 'India'],
  ['el río Mekong', 'Sudeste Asiático'],
  ['el río Congo', 'África Central'],
  ['el río Zambeze', 'África Austral'],
  ['el río Orinoco', 'Venezuela y Colombia'],
  ['el río Paraná', 'Sudamérica (Brasil, Paraguay y Argentina)'],
  ['el río Magdalena', 'Colombia'],
  ['el río Bravo (Río Grande)', 'México y Estados Unidos'],
  ['el río Ebro', 'España'],
  ['el río Guadalquivir', 'España'],
  ['el río Duero', 'España y Portugal'],
  ['el río Tajo', 'España y Portugal'],
  ['el río Rin', 'Europa Occidental'],
  ['el río Po', 'Italia'],
  ['el río Loira', 'Francia'],
  ['el río Éufrates', 'Oriente Próximo (Turquía, Siria e Irak)'],
  ['el río Tigris', 'Oriente Próximo (Turquía e Irak)'],
  ['el río Indo', 'Pakistán e India'],
  ['el río Murray', 'Australia'],
  ['el desierto de Gobi', 'Mongolia y China'],
  ['el desierto del Kalahari', 'África Austral (Botsuana y Namibia)'],
  ['el desierto de Sonora', 'México y Estados Unidos'],
  ['el desierto de Mojave', 'Estados Unidos'],
  ['el desierto de Namibia', 'Namibia'],
  ['el desierto de Rub al-Jali', 'Península Arábiga'],
  ['el gran desierto de Victoria', 'Australia'],
  ['el monte K2', 'Pakistán y China'],
  ['el monte Denali (McKinley)', 'Alaska (Estados Unidos)'],
  ['el monte Elbrús', 'Rusia (Cáucaso)'],
  ['el monte Mont Blanc', 'Francia e Italia'],
  ['el monte Cervino (Matterhorn)', 'Suiza e Italia'],
  ['el volcán Popocatépetl', 'México'],
  ['el volcán Cotopaxi', 'Ecuador'],
  ['el volcán Chimborazo', 'Ecuador'],
  ['el volcán Ojos del Salado', 'Chile y Argentina'],
  ['el monte Cook (Aoraki)', 'Nueva Zelanda'],
  ['la cordillera del Himalaya', 'Asia'],
  ['la cordillera de los Alpes', 'Europa'],
  ['la cordillera de los Apeninos', 'Italia'],
  ['los montes Urales', 'Rusia (frontera Europa-Asia)'],
  ['los montes Cárpatos', 'Europa Central y Oriental'],
  ['las Montañas Rocosas', 'Norteamérica'],
  ['la Sierra Madre Occidental', 'México'],
  ['los montes Atlas', 'Norte de África (Marruecos, Argelia y Túnez)'],
  ['el mar Egeo', 'Entre Grecia y Turquía'],
  ['el mar Adriático', 'Entre Italia y los Balcanes'],
  ['el mar Báltico', 'Norte de Europa'],
  ['el mar Caribe', 'América Central y Antillas'],
  ['el mar de Cortés (Golfo de California)', 'México'],
  ['el lago Como', 'Italia'],
  ['el lago Ginebra (Lemán)', 'Suiza y Francia'],
  ['el lago Ness', 'Escocia (Reino Unido)'],
  ['el Salar de Uyuni', 'Bolivia'],
];

// 60 Sports Legends & Competitions -> Sport
const SPORTS_LEGENDS: Array<[string, string]> = [
  ['Pelé (Edson Arantes do Nascimento)', 'Fútbol'],
  ['Diego Armando Maradona', 'Fútbol'],
  ['Lionel Messi', 'Fútbol'],
  ['Cristiano Ronaldo', 'Fútbol'],
  ['Johan Cruyff', 'Fútbol'],
  ['Zinedine Zidane', 'Fútbol'],
  ['Marta Vieira da Silva', 'Fútbol'],
  ['Michael Jordan', 'Baloncesto'],
  ['LeBron James', 'Baloncesto'],
  ['Kobe Bryant', 'Baloncesto'],
  ['Magic Johnson', 'Baloncesto'],
  ['Pau Gasol', 'Baloncesto'],
  ['Manu Ginóbili', 'Baloncesto'],
  ['Serena Williams', 'Tenis'],
  ['Steffi Graf', 'Tenis'],
  ['Novak Djokovic', 'Tenis'],
  ['Martina Navratilova', 'Tenis'],
  ['Björn Borg', 'Tenis'],
  ['Juan Martín del Potro', 'Tenis'],
  ['Muhammad Ali', 'Boxeo'],
  ['Mike Tyson', 'Boxeo'],
  ['Julio César Chávez', 'Boxeo'],
  ['Manny Pacquiao', 'Boxeo'],
  ['Ayrton Senna', 'Fórmula 1'],
  ['Michael Schumacher', 'Fórmula 1'],
  ['Lewis Hamilton', 'Fórmula 1'],
  ['Juan Manuel Fangio', 'Fórmula 1'],
  ['Fernando Alonso', 'Fórmula 1'],
  ['Max Verstappen', 'Fórmula 1'],
  ['Valentino Rossi', 'Motociclismo'],
  ['Marc Márquez', 'Motociclismo'],
  ['Eddy Merckx', 'Ciclismo'],
  ['Miguel Induráin', 'Ciclismo'],
  ['Nairo Quintana', 'Ciclismo'],
  ['Egan Bernal', 'Ciclismo'],
  ['Tadej Pogačar', 'Ciclismo'],
  ['Simone Biles', 'Gimnasia artística'],
  ['Nadia Comăneci', 'Gimnasia artística'],
  ['Kohei Uchimura', 'Gimnasia artística'],
  ['Carl Lewis', 'Atletismo'],
  ['Jesse Owens', 'Atletismo'],
  ['Eliud Kipchoge', 'Atletismo (Maratón)'],
  ['Yulimar Rojas', 'Atletismo (Salto triple)'],
  ['Javier Sotomayor', 'Atletismo (Salto de altura)'],
  ['Katie Ledecky', 'Natación'],
  ['Mark Spitz', 'Natación'],
  ['Tiger Woods', 'Golf'],
  ['Jack Nicklaus', 'Golf'],
  ['Seve Ballesteros', 'Golf'],
  ['Lorena Ochoa', 'Golf'],
  ['Babe Ruth', 'Béisbol'],
  ['Roberto Clemente', 'Béisbol'],
  ['Shohei Ohtani', 'Béisbol'],
  ['Tom Brady', 'Fútbol americano'],
  ['Wayne Gretzky', 'Hockey sobre hielo'],
  ['Garry Kasparov', 'Ajedrez'],
  ['Magnus Carlsen', 'Ajedrez'],
  ['Bobby Fischer', 'Ajedrez'],
  ['Jonah Lomu', 'Rugby'],
  ['Luciana Aymar', 'Hockey sobre césped'],
];

// 55 Historical Figures & Events -> Key Role / Association
const HISTORICAL_FIGURES: Array<[string, string]> = [
  ['Simón Bolívar', 'Libertador de varias naciones sudamericanas'],
  ['José de San Martín', 'Libertador de Argentina, Chile y Perú'],
  ['Miguel Hidalgo y Costilla', 'Iniciador de la Independencia de México en 1810'],
  ['Benito Juárez', 'Presidente reformista de México en el siglo XIX'],
  ['José Martí', 'Poeta y líder de la independencia de Cuba'],
  ['Bernardo O’Higgins', 'Prócer de la independencia de Chile'],
  ['Toussaint Louverture', 'Líder de la Revolución Haitiana'],
  ['Abraham Lincoln', 'Presidente de EE. UU. durante la Guerra de Secesión'],
  ['Franklin D. Roosevelt', 'Presidente de EE. UU. durante la Gran Depresión y la Segunda Guerra Mundial'],
  ['Winston Churchill', 'Primer ministro británico durante la Segunda Guerra Mundial'],
  ['Charles de Gaulle', 'Líder de la Francia Libre y presidente francés'],
  ['Mahatma Gandhi', 'Líder de la independencia de la India mediante la no violencia'],
  ['Jawaharlal Nehru', 'Primer ministro inaugural de la India independiente'],
  ['Sun Yat-sen', 'Padre fundador de la República de China en 1912'],
  ['Otto von Bismarck', 'Canciller impulsor de la unificación alemana en 1871'],
  ['Giuseppe Garibaldi', 'Militar clave en la unificación de Italia'],
  ['Isabel I de Castilla', 'Reina Católica que patrocinó la expedición de Colón en 1492'],
  ['Carlos V (I de España)', 'Monarca del Imperio español y del Sacro Imperio Romano Germánico'],
  ['Isabel I de Inglaterra', 'Reina de la era isabelina en el siglo XVI'],
  ['Reina Victoria', 'Monarca británica del siglo XIX que dio nombre a la era victoriana'],
  ['Luis XIV de Francia', 'Monarca conocido como el "Rey Sol" en Versalles'],
  ['Pedro el Grande', 'Zar que modernizó Rusia y fundó San Petersburgo'],
  ['Catalina la Grande', 'Emperatriz ilustrada de Rusia en el siglo XVIII'],
  ['Solimán el Magnífico', 'Sultán del apogeo del Imperio otomano en el siglo XVI'],
  ['Saladino', 'Sultán que reconquistó Jerusalén en 1187'],
  ['Carlomagno', 'Emperador coronado en el año 800 que unificó gran parte de Europa occidental'],
  ['Julio César', 'General y estadista romano asesinado en los idus de marzo del 44 a. C.'],
  ['Octavio Augusto', 'Primer emperador romano tras el fin de la República'],
  ['Marco Aurelio', 'Emperador romano y filósofo estoico autor de "Meditaciones"'],
  ['Aníbal Barca', 'General cartaginés que cruzó los Alpes con elefantes'],
  ['Pericles', 'Estadista ateniense del siglo de oro de la democracia clásica'],
  ['Leónidas I', 'Rey espartano que lideró la defensa en las Termópilas'],
  ['Ciro el Grande', 'Fundador del Imperio persa aqueménida'],
  ['Hammurabi', 'Rey de Babilonia célebre por su antiguo código de leyes'],
  ['Tutankamón', 'Faraón egipcio cuya tumba casi intacta se halló en 1922'],
  ['Ramsés II', 'Faraón constructor de Abu Simbel en el Imperio Nuevo egipcio'],
  ['Hatshepsut', 'Una de las mujeres faraón más exitosas del Antiguo Egipto'],
  ['Pachacútec', 'Gobernante que impulsó la expansión del Imperio inca'],
  ['Moctezuma II', 'Tlatoani mexica a la llegada de Hernán Cortés en 1519'],
  ['Sor Juana Inés de la Cruz', 'Escritora y erudita novohispana del siglo XVII'],
  ['Hipatia de Alejandría', 'Matemática, astrónoma y filósofa de la Antigüedad tardía'],
  ['Rosa Parks', 'Activista clave por los derechos civiles en Montgomery (1955)'],
  ['Emmeline Pankhurst', 'Líder del movimiento sufragista británico'],
  ['Clara Campoamor', 'Política defensora del voto femenino en España en 1931'],
  ['Florence Nightingale', 'Pionera de la enfermería moderna y la estadística sanitaria'],
  ['Martín Lutero', 'Teólogo alemán impulsor de la Reforma protestante en 1517'],
  ['Nicolás Copérnico', 'Astrónomo polaco del modelo heliocéntrico'],
  ['Roald Amundsen', 'Explorador noruego que llegó primero al Polo Sur en 1911'],
  ['Edmund Hillary y Tenzing Norgay', 'Primeros alpinistas confirmados en coronar el Everest (1953)'],
  ['Amelia Earhart', 'Primera mujer aviadora en cruzar sola el Atlántico en 1932'],
  ['Charles Lindbergh', 'Aviador del primer vuelo transatlántico sin escalas en solitario (1927)'],
  ['Jacques-Yves Cousteau', 'Oceanógrafo francés co-inventor de la escafandra autónoma'],
  ['Jane Goodall', 'Primatóloga célebre por su estudio de chimpancés en Gombe'],
  ['Alexander von Humboldt', 'Naturalista y explorador alemán que recorrió América Latina'],
  ['Mansa Musa', 'Emperador de Malí en el siglo XIV célebre por su extraordinaria riqueza'],
];

// 45 World Languages -> Official / Main Country
const LANGUAGES_COUNTRIES: Array<[string, string]> = [
  ['el persa (farsi)', 'Irán'],
  ['el turco', 'Turquía'],
  ['el griego moderno', 'Grecia'],
  ['el húngaro (magiar)', 'Hungría'],
  ['el finés', 'Finlandia'],
  ['el polaco', 'Polonia'],
  ['el checo', 'República Checa'],
  ['el rumano', 'Rumanía'],
  ['el sueco', 'Suecia'],
  ['el noruego', 'Noruega'],
  ['el danés', 'Dinamarca'],
  ['el islandés', 'Islandia'],
  ['el neerlandés', 'Países Bajos'],
  ['el hindi', 'India'],
  ['el bengalí', 'Bangladés'],
  ['el tailandés', 'Tailandia'],
  ['el vietnamita', 'Vietnam'],
  ['el indonesio (bahasa)', 'Indonesia'],
  ['el tagalo (filipino)', 'Filipinas'],
  ['el malayo', 'Malasia'],
  ['el jemer', 'Camboya'],
  ['el birmano', 'Birmania'],
  ['el amhárico', 'Etiopía'],
  ['el suajili (oficial junto al inglés)', 'Tanzania y Kenia'],
  ['el hebreo moderno', 'Israel'],
  ['el georgiano', 'Georgia'],
  ['el armenio', 'Armenia'],
  ['el ucraniano', 'Ucrania'],
  ['el búlgaro', 'Bulgaria'],
  ['el croata', 'Croacia'],
  ['el serbio', 'Serbia'],
  ['el albanés', 'Albania'],
  ['el lituano', 'Lituania'],
  ['el letón', 'Letonia'],
  ['el estonio', 'Estonia'],
  ['el mongol', 'Mongolia'],
  ['el nepalí', 'Nepal'],
  ['el cingalés', 'Sri Lanka'],
  ['el urdu', 'Pakistán'],
  ['el guaraní (cooficial junto al español)', 'Paraguay'],
  ['el quechua (cooficial en la región andina)', 'Perú y Bolivia'],
  ['el catalán (único idioma oficial nacional)', 'Andorra'],
  ['el maltés', 'Malta'],
  ['el maorí (cooficial junto al inglés)', 'Nueva Zelanda'],
  ['el irlandés (gaélico)', 'Irlanda'],
];

// 45 Philosophers, Thinkers & Cultural Concepts
const PHILOSOPHY_CULTURE: Array<[string, string]> = [
  ['la frase "Pienso, luego existo" (Cogito, ergo sum)', 'René Descartes'],
  ['el mito de la caverna en "La República"', 'Platón'],
  ['la "Ética a Nicómaco" y el Liceo de Atenas', 'Aristóteles'],
  ['la "Crítica de la razón pura" y el imperativo categórico', 'Immanuel Kant'],
  ['"Así habló Zaratustra" y el concepto de eterno retorno', 'Friedrich Nietzsche'],
  ['"El contrato social" en la Ilustración francesa', 'Jean-Jacques Rousseau'],
  ['la división de poderes en "El espíritu de las leyes"', 'Montesquieu'],
  ['la defensa de la libertad de expresión en "Cándido"', 'Voltaire'],
  ['"La riqueza de las naciones" (1776)', 'Adam Smith'],
  ['"El capital" y el materialismo histórico', 'Karl Marx'],
  ['el empirismo y los derechos naturales en "Dos tratados sobre el gobierno civil"', 'John Locke'],
  ['"Leviatán" y la teoría del estado absolutista', 'Thomas Hobbes'],
  ['la ética racionalista geométrica en "Ética"', 'Baruch Spinoza'],
  ['la teoría del psicoanálisis y "La interpretación de los sueños"', 'Sigmund Freud'],
  ['la psicología analítica y los arquetipos del inconsciente colectivo', 'Carl Gustav Jung'],
  ['el existencialismo de "El ser y la nada"', 'Jean-Paul Sartre'],
  ['el análisis de "La banalidad del mal"', 'Hannah Arendt'],
  ['el "Tractatus Logico-Philosophicus"', 'Ludwig Wittgenstein'],
  ['"La rebelión de las masas" y "Yo soy yo y mi circunstancia"', 'José Ortega y Gasset'],
  ['el racionalismo moral confuciano en "Analectas"', 'Confucio'],
  ['el taoísmo atribuido al "Tao Te Ching"', 'Lao-Tse'],
  ['el budismo y las Cuatro Nobles Verdades', 'Siddhartha Gautama (Buda)'],
  ['la filosofía del "todo fluye" (panta rhei)', 'Heráclito'],
  ['el atomismo filosófico antiguo', 'Demócrito'],
  ['la escuela del jardín y la búsqueda serena del placer', 'Epicuro'],
  ['el cinismo griego y la anécdota del tonel y la linterna', 'Diógenes de Sinope'],
  ['la filosofía estoica en las "Cartas a Lucilio"', 'Séneca'],
  ['la teología escolástica en la "Suma Teológica"', 'Tomás de Aquino'],
  ['"Confesiones" y "La ciudad de Dios"', 'Agustín de Hipona'],
  ['"Utopía" (1516), obra que dio nombre al género', 'Tomás Moro'],
  ['"Elogio de la locura" en el humanismo europeo', 'Erasmo de Róterdam'],
  ['los "Ensayos" como género literario moderno', 'Michel de Montaigne'],
  ['la teoría heliocéntrica defendida filosóficamente hasta la hoguera en 1600', 'Giordano Bruno'],
  ['el método inductivo científico en "Novum Organum"', 'Francis Bacon'],
  ['la falsabilidad como criterio científico', 'Karl Popper'],
  ['el concepto de "cambio de paradigma" científico', 'Thomas Kuhn'],
  ['la teoría de la justicia con el "velo de la ignorancia"', 'John Rawls'],
  ['la "pedagogía del oprimido"', 'Paulo Freire'],
  ['la filosofía del lenguaje y "Vigilar y castigar"', 'Michel Foucault'],
  ['la deconstrucción en filosofía contemporánea', 'Jacques Derrida'],
  ['el principio de la navaja filosófica (la explicación más simple suele ser la mejor)', 'Guillermo de Ockham'],
  ['la teoría de las inteligencias múltiples', 'Howard Gardner'],
  ['la pirámide de la jerarquía de necesidades humanas', 'Abraham Maslow'],
  ['la teoría del desarrollo cognitivo infantil por etapas', 'Jean Piaget'],
  ['la ley de condicionamiento clásico con perros', 'Iván Pávlov'],
];

export function generateExtendedStructuredTrivia(): TriviaQuestion[] {
  const list: TriviaQuestion[] = [];

  // 136 Reverse Capitals -> Country
  const allCountries = Array.from(new Set(CAPITAL_TO_COUNTRY.map(([, c]) => c)));
  CAPITAL_TO_COUNTRY.forEach(([capital, country], idx) => {
    list.push(
      buildMcq(
        `revcap-${idx}`,
        `¿De qué país es capital la ciudad de ${capital}?`,
        country,
        seededPickDistractors(country, allCountries, idx * 19 + 5),
        'Geografía',
        idx * 23 + 3
      )
    );
  });

  // 65 Traditional Dishes -> Country
  const allDishCountries = Array.from(new Set(WORLD_DISHES.map(([, c]) => c)));
  WORLD_DISHES.forEach(([dish, country], idx) => {
    list.push(
      buildMcq(
        `dish-${idx}`,
        `¿A qué país o región se asocia tradicionalmente el plato "${dish}"?`,
        country,
        seededPickDistractors(country, allDishCountries, idx * 29 + 7),
        'Gastronomía',
        idx * 31 + 11
      )
    );
  });

  // 65 Films -> Director
  const allDirectors = Array.from(new Set(FILM_DIRECTORS.map(([, d]) => d)));
  FILM_DIRECTORS.forEach(([film, director], idx) => {
    list.push(
      buildMcq(
        `film-${idx}`,
        `¿Quién dirigió la célebre película "${film}"?`,
        director,
        seededPickDistractors(director, allDirectors, idx * 37 + 13),
        'Cine',
        idx * 41 + 17
      )
    );
  });

  // 65 Musical Works -> Composer/Artist
  const allMusicians = Array.from(new Set(MUSICAL_WORKS.map(([, m]) => m)));
  MUSICAL_WORKS.forEach(([work, artist], idx) => {
    list.push(
      buildMcq(
        `mus-${idx}`,
        `¿Quién creó o popularizó la célebre obra musical "${work}"?`,
        artist,
        seededPickDistractors(artist, allMusicians, idx * 43 + 19),
        'Música',
        idx * 47 + 23
      )
    );
  });

  // 65 Literature Extended -> Author
  const allLitAuthors = Array.from(new Set(LITERATURE_EXTENDED.map(([, a]) => a)));
  LITERATURE_EXTENDED.forEach(([work, author], idx) => {
    list.push(
      buildMcq(
        `lit2-${idx}`,
        `¿Quién es el autor o autora de la obra literaria "${work}"?`,
        author,
        seededPickDistractors(author, allLitAuthors, idx * 53 + 29),
        'Literatura',
        idx * 59 + 31
      )
    );
  });

  // 50 Artworks Extended -> Artist
  const allArtArtists = Array.from(new Set(ARTWORKS_EXTENDED.map(([, a]) => a)));
  ARTWORKS_EXTENDED.forEach(([work, artist], idx) => {
    list.push(
      buildMcq(
        `art2-${idx}`,
        `¿Qué artista realizó la obra "${work}"?`,
        artist,
        seededPickDistractors(artist, allArtArtists, idx * 61 + 37),
        'Arte',
        idx * 67 + 41
      )
    );
  });

  // 65 Inventions & Discoveries -> Inventor/Scientist
  const allInventors = Array.from(new Set(INVENTIONS_DISCOVERIES.map(([, inv]) => inv)));
  INVENTIONS_DISCOVERIES.forEach(([thing, inventor], idx) => {
    list.push(
      buildMcq(
        `inv-${idx}`,
        `¿A quién se atribuye principalmente ${thing}?`,
        inventor,
        seededPickDistractors(inventor, allInventors, idx * 71 + 43),
        'Inventos',
        idx * 73 + 47
      )
    );
  });

  // 60 Demonyms -> Place
  const allDemonyms = Array.from(new Set(DEMONYMS.map(([, d]) => d)));
  DEMONYMS.forEach(([place, demonym], idx) => {
    list.push(
      buildMcq(
        `dem-${idx}`,
        `¿Cuál es el gentilicio de las personas originarias de ${place}?`,
        demonym,
        seededPickDistractors(demonym, allDemonyms, idx * 79 + 53),
        'Cultura',
        idx * 83 + 59
      )
    );
  });

  // 60 Scientific Disciplines -> Name
  const allDisciplines = Array.from(new Set(DISCIPLINES.map(([, d]) => d)));
  DISCIPLINES.forEach(([topic, discipline], idx) => {
    list.push(
      buildMcq(
        `disc-${idx}`,
        `¿Cómo se llama la disciplina que estudia ${topic}?`,
        discipline,
        seededPickDistractors(discipline, allDisciplines, idx * 89 + 61),
        'Ciencia',
        idx * 97 + 67
      )
    );
  });

  // 55 Geo Features -> Region/Country
  const allGeoRegions = Array.from(new Set(GEO_FEATURES.map(([, r]) => r)));
  GEO_FEATURES.forEach(([feature, region], idx) => {
    list.push(
      buildMcq(
        `geo2-${idx}`,
        `¿En qué país o región principal se encuentra ${feature}?`,
        region,
        seededPickDistractors(region, allGeoRegions, idx * 101 + 71),
        'Geografía',
        idx * 103 + 73
      )
    );
  });

  // 60 Sports Legends -> Sport
  const allSports = Array.from(new Set(SPORTS_LEGENDS.map(([, s]) => s)));
  SPORTS_LEGENDS.forEach(([person, sport], idx) => {
    list.push(
      buildMcq(
        `spt-${idx}`,
        `¿En qué deporte alcanzó fama mundial ${person}?`,
        sport,
        seededPickDistractors(sport, allSports, idx * 107 + 79),
        'Deportes',
        idx * 109 + 83
      )
    );
  });

  // 55 Historical Figures -> Role
  const allRoles = Array.from(new Set(HISTORICAL_FIGURES.map(([, r]) => r)));
  HISTORICAL_FIGURES.forEach(([figure, role], idx) => {
    list.push(
      buildMcq(
        `histf-${idx}`,
        `¿Por qué es célebre en la historia ${figure}?`,
        role,
        seededPickDistractors(role, allRoles, idx * 113 + 89),
        'Historia',
        idx * 127 + 97
      )
    );
  });

  // 45 Languages -> Country
  const allLangCountries = Array.from(new Set(LANGUAGES_COUNTRIES.map(([, c]) => c)));
  LANGUAGES_COUNTRIES.forEach(([lang, country], idx) => {
    list.push(
      buildMcq(
        `lang-${idx}`,
        `¿En qué país es lengua oficial principal ${lang}?`,
        country,
        seededPickDistractors(country, allLangCountries, idx * 131 + 101),
        'Cultura',
        idx * 137 + 103
      )
    );
  });

  // 45 Philosophy & Thinkers -> Author
  const allThinkers = Array.from(new Set(PHILOSOPHY_CULTURE.map(([, t]) => t)));
  PHILOSOPHY_CULTURE.forEach(([concept, thinker], idx) => {
    list.push(
      buildMcq(
        `phil-${idx}`,
        `¿Con qué pensador o pensadora se asocia ${concept}?`,
        thinker,
        seededPickDistractors(thinker, allThinkers, idx * 139 + 107),
        'Filosofía',
        idx * 149 + 109
      )
    );
  });

  return list;
}
