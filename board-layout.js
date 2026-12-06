/* Shared measured geometry for the input board and composite preview. */
(() => {
  const measure=document.createElement('span');
  measure.setAttribute('aria-hidden','true');
  Object.assign(measure.style,{position:'absolute',left:'0',top:'0',visibility:'hidden',width:'max-content',
    whiteSpace:'nowrap',fontFamily:'"Saira Extra Condensed", system-ui, sans-serif',fontWeight:'600',fontVariantNumeric:'tabular-nums'});
  document.body.append(measure);
  const metrics=document.createElement('canvas').getContext('2d');
  const maxSide=25,maxClues=12;
  const rowClueGap=2.5,columnClueGap=3,paddingX=2,paddingY=2;
  const measurements=new Map(),tokenMetrics=new Map();
  function measureToken(number,font){
    const key=`${font}:${number}`;
    if(!tokenMetrics.has(key)){
      measure.style.fontSize=font+'px';
      measure.textContent=String(number);
      tokenMetrics.set(key,measure.getBoundingClientRect().width);
    }
    return tokenMetrics.get(key);
  }
  function widestRow(widths){
    const memo=new Map();
    function remainingWidth(cells,slots,previous){
      if(!cells||!slots)return 0;
      const key=(cells*(maxClues+1)+slots)*4+previous;
      if(memo.has(key))return memo.get(key);
      let widest=0;
      for(let height=1;height<=3;height++){
        // Equal consecutive runs require one empty cell between them.
        const available=cells-Number(height===previous);
        for(let length=1;length<=available;length++){
          const rest=remainingWidth(available-length,slots-1,height);
          widest=Math.max(widest,widths[height*length]+(rest?rowClueGap+rest:0));
        }
      }
      memo.set(key,widest);
      return widest;
    }
    return remainingWidth(maxSide,maxClues,0);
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
  function measureGutters(font){
    if(measurements.has(font))return measurements.get(font);
    const widths=Array(3*maxSide+1).fill(0);
    for(let height=1;height<=3;height++){
      for(let length=1;length<=maxSide;length++){
        const value=height*length;
        widths[value]=measureToken(value,font);
      }
    }
    const rowExtent=widestRow(widths);
    const columnWidth=Math.max(font,Math.max(...widths)+rowClueGap);
    metrics.font=`600 ${font}px "Saira Extra Condensed", system-ui`;
    const digits='0123456789'.split('').map(n=>metrics.measureText(n));
    const inkHeight=Math.max(...digits.map(digit=>digit.actualBoundingBoxAscent))+Math.max(...digits.map(digit=>digit.actualBoundingBoxDescent));
    const lineHeight=(inkHeight||font)+columnClueGap;
    const heightFor=count=>Math.ceil(font+(count-1)*lineHeight+2*paddingY);
    const left=Math.ceil(rowExtent+2*paddingX);
    const value={left,top:heightFor(maxClues),columnWidth,lineHeight,end:font+4};
    measurements.set(font,value);
    return value;
  }
  window.getStackBoardLayout=(maxWidth,maxHeight=Infinity)=>{
    const targetFont=Math.min(maxWidth,maxHeight)/35;
    // At a minimum, the gutters and every cell need to fit a full line of text.
    const widthLimit=(maxWidth-2*paddingX-4)/(maxSide+1);
    const heightLimit=(maxHeight-2*paddingY-4)/(maxSide+2);
    const startFont=Math.max(1,Math.min(targetFont,widthLimit,heightLimit));
    for(let font=startFont;;font=Math.max(1,font-.25)){
      const {left,top,columnWidth,lineHeight,end}=measureGutters(font);
      const boardSide=Math.min(maxWidth-left-end,maxHeight-top-end);
      if(boardSide/maxSide<columnWidth&&font>1)continue;
      const cell=Math.max(.1,boardSide/N);
      const coordinatePadding=Math.min(6,left/6,top/6);
      const coordinateSize=Math.max(1,Math.min(12,12*(left-2*coordinatePadding)/measureToken(`${N},${N}`,12),(top-2*coordinatePadding)/1.2));
      return {width:left+N*cell+end,height:top+N*cell+end,left,top,paddingX,paddingY,coordinatePadding,coordinateSize,previewSize:Math.max(0,Math.min(left,top)-4),end,cell,font,gap:rowClueGap,padding:0,lineHeight,columnGap:columnClueGap};
    }
  };
})();
