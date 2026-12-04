/* Shared measured geometry for the input board and composite preview. */
(() => {
  const measure=document.createElement('span');
  measure.setAttribute('aria-hidden','true');
  Object.assign(measure.style,{position:'absolute',left:'0',top:'0',visibility:'hidden',width:'max-content',
    whiteSpace:'nowrap',fontFamily:'"Barlow Condensed", system-ui, sans-serif',fontWeight:'500',fontVariantNumeric:'tabular-nums'});
  document.body.append(measure);
  const profile=globalThis.StackLayoutProfile;
  const referenceSize=profile?.size||N;
  const asClues=({rows,columns})=>[...rows.map(groups=>({axis:'row',groups})),...columns.map(groups=>({axis:'col',groups}))];
  const sizeProfile=globalThis.StackSizeLayoutProfile;
  const sizeClues=sizeProfile?asClues(sizeProfile):[...C.clues.flat(),...C.combinedClues];
  const clues=profile?[...asClues(profile),...sizeClues]:sizeClues;
  const slots={row:Math.max(1,...clues.filter(c=>c.axis==='row').map(c=>c.groups.length)),col:Math.max(1,...clues.filter(c=>c.axis==='col').map(c=>c.groups.length))};
  const sizeColumnSlots=Math.max(1,...sizeClues.filter(c=>c.axis==='col').map(c=>c.groups.length));
  const rowClueGap=2,columnClueGap=.5;
  const measurements=new Map(),viewMeasurements=new Map(),tokenMetrics=new Map();
  function measureToken(number,font){
    const key=`${font}:${number}`;
    if(!tokenMetrics.has(key)){
      measure.style.fontSize=font+'px';
      measure.textContent=String(number);
      tokenMetrics.set(key,measure.getBoundingClientRect().width);
    }
    return tokenMetrics.get(key);
  }
  function packedRowWidth(groups,font){
    return groups.reduce((sum,n)=>sum+measureToken(n,font),0)+Math.max(0,groups.length-1)*rowClueGap;
  }
  window.getStackCluePositions=(groups,axis,layout)=>{
    if(axis==='col'){
      const bottomCenter=layout.top-layout.paddingY-layout.font/2;
      return groups.map((_,i)=>bottomCenter-(groups.length-1-i)*layout.lineHeight);
    }
    let edge=layout.left-layout.paddingX;
    const positions=[];
    for(let i=groups.length-1;i>=0;i--){
      const width=measureToken(groups[i],layout.font);
      positions[i]=edge-width/2;
      edge-=width+rowClueGap;
    }
    return positions;
  };
  function measureGutters(font,reference,compact){
    const key=compact?'compact:'+font:font;
    if(viewMeasurements.has(key))return viewMeasurements.get(key);
    const {lineHeight,referenceLeft,referenceTop}=reference;
    const view=compact?sizeClues:clues;
    const rowExtent=Math.max(0,...view.filter(c=>c.axis==='row').map(c=>packedRowWidth(c.groups,font)));
    const colExtent=(compact?sizeColumnSlots:slots.col)*lineHeight-columnClueGap;
    const paddingX=Math.min(2,Math.max(0,(referenceLeft-rowExtent)/2)),paddingY=Math.min(2,Math.max(0,(referenceTop-colExtent)/2));
    const labelWidth=measureToken(`${referenceSize},${referenceSize}`,font);
    const left=Math.ceil(Math.max(rowExtent+2*paddingX,labelWidth+12));
    const top=Math.max(Math.ceil(colExtent+2*paddingY),Math.min(referenceTop,Math.ceil(font*1.2+12)));
    const coordinatePadding=Math.min(6,left/6,top/6);
    const coordinateSize=Math.max(1,Math.min(12,12*(left-2*coordinatePadding)/measureToken(`${N},${N}`,12),(top-2*coordinatePadding)/1.2));
    const packed={left,top,paddingX,paddingY,coordinatePadding,coordinateSize,previewSize:Math.max(0,Math.min(left,top)-4)};
    viewMeasurements.set(key,packed);
    return packed;
  }
  window.getStackBoardLayout=(maxWidth,maxHeight=Infinity,{compact=false}={})=>{
    for(let font=maxWidth<600?9:11;font>=1;font-=.25){
      if(!measurements.has(font)){
        const slotWidth=Math.ceil(Math.max(font,...clues.filter(c=>c.axis==='row').flatMap(c=>c.groups.map(n=>measureToken(n,font)+2))));
        const columnWidth=Math.max(font,...clues.filter(c=>c.axis==='col').flatMap(c=>c.groups.map(n=>measureToken(n,font)+2)));
        const lineHeight=font+columnClueGap,referenceLeft=slots.row*slotWidth,referenceTop=slots.col*Math.ceil(lineHeight),end=font+4;
        measurements.set(font,{columnWidth,lineHeight,referenceLeft,referenceTop,end});
      }
      const reference=measurements.get(font);
      const {columnWidth,lineHeight,referenceLeft,referenceTop,end}=reference;
      // Keep glyph size and horizontal spacing stable while fitting the compact clue gutters.
      const referenceCell=Math.min((maxWidth-referenceLeft-end)/referenceSize,(maxHeight-referenceTop-end)/referenceSize);
      if(referenceCell<columnWidth&&font>1)continue;
      const shared=measureGutters(font,reference,false);
      const sharedCell=Math.min((maxWidth-shared.left-end)/N,(maxHeight-shared.top-end)/N);
      if(sharedCell*N/referenceSize<columnWidth&&font>1)continue;
      // Preserve the shared digit size and reserve space for every clue of this grid size.
      const packed=compact?measureGutters(font,reference,true):shared,{left,top}=packed;
      const cell=Math.max(.1,Math.min((maxWidth-left-end)/N,(maxHeight-top-end)/N));
      return {width:left+N*cell+end,height:top+N*cell+end,...packed,end,cell,font,gap:rowClueGap,padding:0,lineHeight,columnGap:columnClueGap};
    }
  };
})();
