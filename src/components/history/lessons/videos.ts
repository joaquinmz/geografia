import type { Lesson, LessonMedia } from './types';

/**
 * Vídeos revisados a mano (viendo fotogramas) que sí son del tema de su clase.
 * El buscador emparejaba por palabras sueltas y metía vídeos ajenos (los chalecos amarillos en el
 * Verdún de 1916, por ejemplo), así que el reproductor solo enseña los de esta lista o los que
 * lleguen con `checked: true` en los datos.
 */
const REVIEWED: Record<string, string[]> = {
  '04-mesopotamia': [
    "Uruk_(latine).webm.480p.vp9.webm",
  ],
  '05-egipto': [
    "Les_Pyramides,_1897.webm.480p.vp9.webm",
    "Giza_pyramid_complex_3D_flyover.webm.480p.vp9.webm",
  ],
  '11-persia': [
    "Persepolis.webm.480p.vp9.webm",
    "Persepolis,_what_a_great_place_to_see.webm.480p.vp9.webm",
  ],
  '13-alejandro': [
    "Persepolis,_capital_of_Persia_(TerraX,_English_redub).webm.480p.vp9.webm",
  ],
  '16-roma-republica': [
    "Roman_Empire_map.ogv.480p.vp9.webm",
  ],
  '17-roma-imperio': [
    "Limes.webm.480p.vp9.webm",
  ],
  '22-islam': [
    "Hajj.ogv.240p.vp9.webm",
    "Dome_of_the_Rock_December_2019.webm.480p.vp9.webm",
    "Dome_of_the_Rock_from_the_Bell_Tower_of_the_Lutheran_Church_of_the_Redeemer_MVI_8003.ogv.480p.vp9.webm",
  ],
  '24-carlomagno': [
    "Die_Aachener_Kaiserpfalz_(CC_BY-SA_4.0).webm.480p.vp9.webm",
  ],
  '34-aztecas-incas': [
    "Templo_mayor.ogv.240p.vp9.webm",
  ],
  '41-mogoles': [
    "Taj_Mahal_-_Mausoleum_der_Liebe_(CC_BY-SA_4.0).webm.480p.vp9.webm",
  ],
  '50-revolucion-francesa': [
    "Der_Sturm_auf_die_Bastille.webm.480p.vp9.webm",
    "Die_Französische_Revolution_und_Napoleon_-_Planet_Wissen.webm.480p.vp9.webm",
  ],
  '58-reparto-africa': [
    "Canal_de_Suez_Egypte,_1928.webm.480p.vp9.webm",
  ],
  '59-primera-guerra': [
    "Régions_dévastées_du_front_de_Verdun_-_AI37942.webm.480p.vp9.webm",
    "Front_de_Verdun,_la_Woëvre,_l'Argonne_-_AI85302.webm.480p.vp9.webm",
  ],
  '62-segunda-guerra-europa': [
    "Why_We_Fight_-_Battle_of_Britain.webm.480p.vp9.webm",
    "Why_We_Fight_The_Battle_of_Russia.webm.480p.vp9.webm",
    "Stalingrad-_The_Campaign_-Y7HeYmR7M0.webm.480p.vp9.webm",
    "Сталинград_-_The_City_That_Stopped_Hitler-_Heroic_Stalingrad_(1943)_фильм_смотреть_онлайн.webm.480p.vp9.webm",
  ],
  '64-guerra-fria': [
    "Berlin_Airlift_40th_Anniversary_Airforce_Now_1983.webm.240p.vp9.webm",
  ],
  '65-revolucion-china': [
    "CIA_Archives_Chinas_Great_Leap_Forward_Part_3_1958.ogv.240p.vp9.webm",
    "CIA_Archives_Chinas_Great_Leap_Forward_Part_2_1958.ogv.240p.vp9.webm",
    "CIA_Archives_Chinas_Great_Leap_Forward_Part_1_1958.ogv.240p.vp9.webm",
  ],
  '66-descolonizacion-asia': [
    "Salt_March.ogv.240p.vp9.webm",
    "Refugees_on_train_roof_during_Partition.ogv.240p.vp9.webm",
  ],
  '67-descolonizacion-africa': [
    "1956-05-21_France_Digs_in_For_Total_War_in_Algeria.ogv.480p.vp9.webm",
    "Algier1954.ogv.480p.vp9.webm",
    "1962-03-22_Algeria_tense_cease_fire.ogv.480p.vp9.webm",
  ],
  '68-carrera-espacial': [
    "1957-10-07_New_Moon.ogv.480p.vp9.webm",
    "1961-04-19_First_Pictures-Yuri_Gagarin-selection.ogv.480p.vp9.webm",
    "President_Kennedy's_Speech_at_Rice_University.ogv.480p.vp9.webm",
    "President_Kennedy_speech_on_the_space_effort_at_Rice_University,_September_12,_1962.ogv.240p.vp9.webm",
    "AP11_FINAL_APPROACH.ogv.240p.vp9.webm",
    "A_New_Look_at_the_Apollo_11_Landing_Site.ogv.480p.vp9.webm",
  ],
  '69-oriente-proximo': [
    "1956-07-30_Suez_Canal_Seized.ogv.240p.vp9.webm",
    "1956-08-06_Suez_Crisis.ogv.240p.vp9.webm",
    "Suez_Crisis_aftermath.ogv.240p.vp9.webm",
    "1967-06-06_Mid-East.ogv.240p.vp9.webm",
    "President_Carter's_Remarks_on_Joint_Statement_at_Camp_David_Summit_(September_17,_1978)_Jimmy_Carter.ogv.480p.vp9.webm",
    "Part_of_the_marching_of_the_people_during_the_Iranian_Revolution_1979.webm.240p.vp9.webm",
  ],
  '71-mundo-global': [
    "Paris_agreement_signed.webm.480p.vp9.webm",
    "WHO_EN_3_Working_Together_03Mar2021.webm.480p.vp9.webm",
  ],
  'a-ancient-carthage': [
    "Carthago.webm.480p.vp9.webm",
  ],
  'a-history-of-algeria': [
    "Algerian_Economy_1972.ogv.240p.vp9.webm",
  ],
};

/** Nombre del archivo, sin parámetros ni segundo de inicio. */
export const videoFile = (src: string) => decodeURIComponent(src.split(/[?#]/)[0].split('/').pop() ?? '');

export const videoIsReviewed = (lessonId: string, m: LessonMedia) =>
  m.checked === true || (!!m.src && !!REVIEWED[lessonId]?.includes(videoFile(m.src)));

/** Quita de la clase los vídeos sin revisar. Las fotos vienen del propio artículo y se quedan. */
export function withReviewedVideos(lesson: Lesson): Lesson {
  return {
    ...lesson,
    scenes: lesson.scenes.map((s) =>
      s.media ? { ...s, media: s.media.filter((m) => m.type !== 'video' || videoIsReviewed(lesson.id, m)) } : s,
    ),
  };
}
