'use strict';
const knowledgeTab=document.createElement('button');knowledgeTab.dataset.view='knowledge';knowledgeTab.textContent='Conhecimento';document.querySelector('nav').append(knowledgeTab);
function loadKnowledge(){mountKnowledge($('#knowledge-board'),(path,body)=>api('/api/knowledge'+path,body),{downloadUrl:id=>'/api/knowledge/download?id='+encodeURIComponent(id)});}
