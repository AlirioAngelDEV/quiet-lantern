'use strict';
const spanish={
  "Timer mode": "Modo del reloj",
  "Focus": "Enfoque",
  "Break": "Descanso",
  "Open planner (T)": "Abrir agenda (T)",
  "Open planner": "Abrir agenda",
  "Planner": "Agenda",
  "Sound settings": "Ajustes de sonido",
  "Music": "Música",
  "Master volume": "Volumen general",
  "Off": "Apagado",
  "Moonlight": "Luz de luna",
  "First light": "Primer sol",
  "Autumn letter": "Carta de otoño",
  "Light rain": "Lluvia fina",
  "Embers": "Brasas",
  "Forest at dusk": "Bosque al anochecer",
  "Mute": "Silenciar",
  "Unmute": "Activar sonido",
  "Play chime": "Probar campana",
  "Play with Ember": "Jugar con Ember",
  "Ember, a little flame in a lantern": "Ember, una pequeña llama en un candil",
  "Duration in minutes": "Duración en minutos",
  "Reset (R)": "Reiniciar (R)",
  "Reset timer": "Reiniciar el reloj",
  "Reset the timer?": "¿Reiniciar el reloj?",
  "This interval won’t count as completed. Both focus notes will stay.": "Este intervalo no contará como completado. Se conservarán las notas de ambos.",
  "Keep going": "Continuar",
  "Reset": "Reiniciar",
  "Switch": "Cambiar",
  "Reset this timer?": "¿Reiniciar el reloj?",
  "End the break early?": "¿Terminar el descanso antes de tiempo?",
  "End this focus early?": "¿Terminar la sesión antes de tiempo?",
  "Full screen": "Pantalla completa",
  "Exit full screen": "Salir de pantalla completa",
  "Switch to break": "Pasar al descanso",
  "Switch to focus": "Pasar al enfoque",
  "Paused": "En pausa",
  "Resting": "Descansando",
  "Focusing": "En concentración",
  "Ready": "Todo listo",
  "Well done": "¡Bien hecho!",
  "Rested": "Descanso terminado",
  "Pause": "Pausar",
  "Resume": "Reanudar",
  "Start focus": "Iniciar enfoque",
  "Start break": "Iniciar descanso",
  "Space": "Espacio",
  "Ready for": "Ahora:",
  "Up next": "Después:",
  "min focus": "min de enfoque",
  "min break": "min de descanso",
  "session completed": "sesión completada",
  "sessions completed": "sesiones completadas",
  "My focus": "Mi objetivo",
  "Partner": "Pareja",
  "Open planner to choose a task": "Elige una tarea en la agenda",
  "Daily planner": "Agenda diaria",
  "Change the number of people": "Cambiar el número de personas",
  "Previous day": "Día anterior",
  "Next day": "Día siguiente",
  "Go to today": "Ir a hoy",
  "Focus duration": "Duración del enfoque",
  "Task details": "Detalles de la tarea",
  "Task": "Tarea",
  "Planned pomodoros": "Pomodoros previstos",
  "Pick up here next time": "Punto de retorno",
  "What’s the next small step?": "¿Cuál es el siguiente paso?",
  "Cancel": "Cancelar",
  "Save": "Guardar",
  "Reopen": "Reabrir",
  "Complete": "Completar",
  "Edit": "Editar",
  "Focus on": "Elegir tarea:",
  "Edit task and return note": "Editar tarea y punto de retorno",
  "Today": "Hoy",
  "Copy to today with progress": "Copiar a hoy con el progreso",
  "Change page color": "Cambiar color de la página",
  "Name on page": "Nombre en la página",
  "Edit name": "Editar nombre",
  "Daily plan": "Plan del día",
  "Add another task…": "Otra tarea…",
  "What will you focus on?": "¿En qué te enfocarás?",
  "New task for": "Nueva tarea para",
  "Add task": "Añadir tarea",
  "Edit return note": "Editar punto de retorno",
  "＋ Return note": "＋ Punto de retorno",
  "Leave a note for next time": "Dejar una nota para la próxima sesión",
  "All done for today": "Todo listo por hoy",
  "One small step at a time": "Un paso a la vez",
  "Solo": "Individual",
  "Together": "En pareja",
  "Start together": "Empezar juntos",
  "Back to timer": "Volver al reloj",
  "Back to today": "Volver a hoy",
  "Timer": "Reloj",
  "minute focus": "min de enfoque",
  "Check your audio output. The timer is still available.": "Revisa la salida de audio. El reloj sigue disponible.",
  "Could not save your planner. Check available disk space.": "No se pudo guardar la agenda. Revisa el espacio disponible.",
  "Could not save your notes or settings.": "No se pudieron guardar las notas o los ajustes.",
  "Planner file unreadable. Changes will only last until you close Quiet Lantern.": "No se pudo leer la agenda. Los cambios se perderán al cerrar Quiet Lantern.",
  "Could not read the planner file. It will not be overwritten.": "No se pudo leer la agenda. El archivo no se sobrescribirá.",
  "Could not save the language preference.": "No se pudo guardar el idioma.",
  "Language": "Idioma",
  "Enter a task.": "Escribe una tarea.",
  "Choose a whole number from 1 to 99.": "Elige un número entero entre 1 y 99."
};
let locale='es';
function setLocale(code){locale=code==='en'?'en':'es'}
function tr(text){return locale==='es'&&Object.hasOwn(spanish,text)?spanish[text]:text}
function profileName(name,side){
  return name===(side?'Partner':'My focus')?tr(name):name;
}
function sessionLabel(n){
  return n+' '+tr(n===1?'session completed':'sessions completed');
}
function dayLabel(day){
  return new Date(day+'T12:00:00').toLocaleDateString(locale==='es'?'es-ES':'en-US',
    {weekday:'short',month:'short',day:'numeric',year:'numeric'});
}
function initLanguage(change){
  setLocale(document.documentElement.lang);
  const staticLabels=[];
  // Only capture interface text before mounting the user's planner.
  for(const item of document.querySelectorAll('button,button span,label,label span,option,nav,#planner,#choices,#minutes,#question,#confirm p,#editTitle,#goalNote,#mascot img')){
    for(const attr of ['title','aria-label','placeholder','alt']){
      const original=item.getAttribute(attr);
      if(original&&Object.hasOwn(spanish,original))staticLabels.push(()=>item.setAttribute(attr,tr(original)));
    }
    for(const text of item.childNodes){
      if(text.nodeType!==3)continue;
      const original=text.nodeValue.trim();
      if(Object.hasOwn(spanish,original))staticLabels.push(()=>text.nodeValue=tr(original));
    }
  }
  function apply(){
    document.documentElement.lang=locale;
    for(const update of staticLabels)update();
    for(const group of document.querySelectorAll('.language')){
      group.setAttribute('aria-label',tr('Language'));
      for(const b of group.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.lang===locale));
    }
  }
  for(const b of document.querySelectorAll('.language button')){
    b.onclick=()=>{
      if(locale===b.lang)return;
      setLocale(b.lang);apply();change(locale);
    };
  }
  document.addEventListener('invalid',e=>{
    if(e.target.closest('#planner,#editGoal'))
      e.target.setCustomValidity(tr(e.target.type==='number'?'Choose a whole number from 1 to 99.':'Enter a task.'));
  },true);
  document.addEventListener('input',e=>{if(e.target.setCustomValidity)e.target.setCustomValidity('')});
  apply();
}
if(typeof module!=='undefined')module.exports={setLocale,tr,dayLabel,sessionLabel,profileName};
