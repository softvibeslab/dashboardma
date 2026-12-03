export const users = [
  {id:'ba',name:'Analista sintético',email:'ba@example.test',roles:['editor','coordinator']},
  {id:'reviewer',name:'Revisor sintético',email:'reviewer@example.test',roles:['reviewer']},
  {id:'qa',name:'QA sintético',email:'qa@example.test',roles:['qa']},
  {id:'dev',name:'Desarrollador sintético',email:'dev@example.test',roles:['editor']},
  {id:'peer',name:'Segundo revisor sintético',email:'peer@example.test',roles:['reviewer']}
];

export const actor = id => ({...structuredClone(users.find(user=>user.id===id)),authenticated:true,mode:'local-review'});
export const caseId = n => `00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
export const completeDeclarations = () => Object.fromEntries(['preconditions','dependencies','wireframes'].map(section=>[section,{status:'not-applicable',rationale:'No aplica al ejemplo sintético.'}]));
export const completeFunctional = () => ({
  title:'Consulta de solicitudes sintéticas',initiative:'Piloto ficticio',need:'Consultar el estado de una solicitud ficticia.',
  inScope:['Consultar una solicitud'],outOfScope:['Modificar la solicitud'],actors:['Solicitante'],
  processSteps:['Abrir la consulta','Consultar el estado'],preconditions:[],dependencies:[],
  businessRules:['Solo mostrar solicitudes del contexto autorizado'],wireframes:[],
  criteria:[
    {id:'AC-1',text:'Consultar una solicitud existente.',expectedOutcome:'Muestra el estado registrado.',sourceRefs:[],reviewerId:'reviewer'},
    {id:'AC-2',text:'Consultar una solicitud ausente.',expectedOutcome:'Informa que no existe.',sourceRefs:[],reviewerId:'qa'}
  ],
  scenarios:[{id:'SC-1',criterionId:'AC-1',preconditions:'Solicitud sintética existente',steps:['Abrir consulta','Introducir ID ficticio'],expectedResult:'Se muestra el estado',testData:'SIMULADO IA: SOL-001',status:'planned'}],
  questions:[{id:'Q-1',text:'¿Qué estado se muestra?',ownerId:'qa',blocking:true,answer:'',rationale:''}]
});
