const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const { test } = require('node:test');
const filename=path.join(__dirname,'../app/ThreeChess.ts');
const mod = new Module(filename,module);
mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},
  fileName:filename
}).outputText,filename);
const {ThreeChess,THREE_CELLS,THREE_SIDES}=mod.exports;
const K=(color)=>({type:'k',color});
const P=(color,dir=1,moved=true)=>({type:'p',color,pawnDir:dir,moved});
const R=(color)=>({type:'r',color});
const B=(color)=>({type:'b',color});
const N=(color)=>({type:'n',color});
const Q=(color)=>({type:'q',color});
const kings={'0:e1':K('w'),'1:e1':K('b'),'2:e1':K('g')};
const custom=(pieces,turn='w',eliminated=[])=>new ThreeChess({pieces,turn,eliminated});
const targets=(game,from)=>game.moves({square:from,verbose:true}).map(m=>m.to);
const move=(game,from,to)=>game.move({from,to,promotion:'q'});
const inventory=(game)=>THREE_CELLS.filter(s=>game.get(s));

test('96 unique cells, 48 pieces; symmetrical starting position',()=>{
  const game=new ThreeChess();
  assert.equal(THREE_CELLS.length,96);
  assert.equal(new Set(THREE_CELLS).size,96);
  assert.equal(inventory(game).length,48);
  for(const [sector,color] of THREE_SIDES.entries()){
    assert.equal(inventory(game).filter(s=>game.get(s).color===color).length,16);
    assert.equal(game.get(sector+':e1').type,'k');
    assert.equal(game.get(sector+':e2').type,'p');
    assert.equal(game.isCheck(color),false);
  }
  assert.equal(game.moves().length,20);
});

test('players rotate white, black, green; illegal off-turn and self capture leave board intact',()=>{
  const game=new ThreeChess();
  assert.throws(()=>move(game,'1:a2','1:a3'),/Illegal/);
  assert.throws(()=>move(game,'0:e1','0:d1'),/Illegal/);
  assert.equal(move(game,'0:a2','0:a4').special,'double');
  assert.equal(game.turn(),'b');
  move(game,'1:h2','1:h4');
  assert.equal(game.turn(),'g');
  move(game,'2:e2','2:e3');
  assert.equal(game.turn(),'w');
  assert.equal(game.history().length,3);
  assert.equal(game.get('0:a2'),undefined);
  assert.equal(game.get('2:e3').color,'g');
});

test('pawn crosses mirrored seam, direction reverses, and continues outward',()=>{
  const game=custom({...kings,'0:e4':P('w')});
  assert.deepEqual(targets(game,'0:e4'),['1:d4']);
  move(game,'0:e4','1:d4');
  assert.equal(game.get('1:d4').pawnDir,-1);
  assert.equal(game.get('0:e4'),undefined);
  move(game,'1:e1','1:f1');
  move(game,'2:e1','2:f1');
  assert.deepEqual(targets(game,'1:d4'),['1:d3']);
  move(game,'1:d4','1:d3');
});

test('left seam is mirror of right seam, and cavalry may jump across seams',()=>{
  const left=custom({...kings,'0:d4':P('w')});
  assert.deepEqual(targets(left,'0:d4'),['2:e4']);
  const knight=custom({...kings,'0:f3':N('w')});
  assert.ok(targets(knight,'0:f3').some(s=>s.startsWith('1:')));
});

test('rook rays continue into the adjacent sector and stop at first obstruction',()=>{
  const game=custom({...kings,'0:f3':R('w'),'1:c3':P('g',-1)});
  const spaces=targets(game,'0:f3');
  assert.ok(spaces.includes('0:f4'));
  assert.ok(spaces.includes('1:c4'));
  assert.ok(spaces.includes('1:c3'));
  assert.ok(!spaces.includes('1:c2'));
  assert.equal(move(game,'0:f3','1:c3').captured,'p');
  assert.equal(game.get('1:c3').color,'w');
});

test('diagonal seam mirror works but ambiguous d–e junction diagonal is not a direct step',()=>{
  const game=custom({...kings,'0:f4':B('w')});
  assert.ok(targets(game,'0:f4').includes('1:d4'));
  const seamKing=custom({'0:d4':K('w'),'1:h1':K('b'),'2:a1':K('g')});
  assert.ok(!targets(seamKing,'0:d4').includes('1:d4'));
  assert.ok(targets(seamKing,'0:d4').includes('2:e4'));
});

test('pawn may capture across a seam, but not a king',()=>{
  const game=custom({...kings,'0:e4':P('w'),'1:c4':N('b')});
  assert.ok(targets(game,'0:e4').includes('1:c4'));
  assert.equal(move(game,'0:e4','1:c4').captured,'n');
  assert.equal(game.get('1:c4').pawnDir,-1);
  const check=custom({'0:e1':K('w'),'1:c4':K('b'),'2:e1':K('g'),'0:e4':P('w')});
  assert.equal(check.isCheck('b'),true);
  assert.ok(!targets(check,'0:e4').includes('1:c4'));
});

test('pawn promotes on a foreign outer rank, not before',()=>{
  const game=custom({...kings,'1:d2':P('w',-1)});
  const promoted=move(game,'1:d2','1:d1');
  assert.equal(promoted.promotion,'q');
  assert.equal(game.get('1:d1').type,'q');
});

test('check by either adversary and pinned piece cannot expose its king',()=>{
  const a=custom({...kings,'0:e4':R('b')});
  const b=custom({...kings,'0:e4':R('g')});
  assert.equal(a.isCheck(),true);
  assert.equal(b.isCheck(),true);
  const pinned=custom({...kings,'0:e4':R('g'),'0:e2':B('w')});
  assert.equal(pinned.isCheck(),false);
  assert.equal(targets(pinned,'0:e2').length,0);
});

test('castling moves king and rook; may not castle across an attacked square',()=>{
  const game=custom({...kings,'0:h1':R('w')});
  assert.ok(targets(game,'0:e1').includes('0:g1'));
  const m=move(game,'0:e1','0:g1');
  assert.equal(m.special,'castle-k');
  assert.equal(game.get('0:g1').type,'k');
  assert.equal(game.get('0:f1').type,'r');
  assert.equal(game.get('0:h1'),undefined);
  const blocked=custom({...kings,'0:h1':R('w'),'0:f4':R('g')});
  assert.ok(!targets(blocked,'0:e1').includes('0:g1'));
});

test('en passant is available on the following opposing turn',()=>{
  const game=custom({...kings,'1:e2':P('b',1,false),'1:d4':P('g',-1)},'b');
  move(game,'1:e2','1:e4');
  assert.equal(game.turn(),'g');
  const capture=move(game,'1:d4','1:e3');
  assert.equal(capture.special,'en-passant');
  assert.equal(capture.captured,'p');
  assert.equal(game.get('1:e4'),undefined);
  assert.equal(game.get('1:e3').color,'g');
});

test('en passant expires after an intervening move',()=>{
  const game=custom({...kings,'1:e2':P('b',1,false),'1:d4':P('w',-1)},'b');
  move(game,'1:e2','1:e4');
  move(game,'2:e1','2:f1');
  assert.ok(!targets(game,'1:d4').includes('1:e3'));
});

test('checkmate removes an army and skips it; king captures always illegal',()=>{
  const game=custom({'0:e1':K('w'),'1:a1':K('b'),'2:e1':K('g'),'1:b2':Q('w'),'1:b4':R('w'),'1:h2':P('b')});
  assert.equal(game.isCheck('b'),true);
  // No king capture is ever available to the white queen.
  assert.ok(!targets(game,'1:b2').includes('1:a1'));
  move(game,'0:e1','0:f1');
  assert.deepEqual(game.eliminated(),['b']);
  assert.equal(game.turn(),'g');
  assert.equal(game.get('1:a1'),undefined);
  assert.equal(game.get('1:h2'),undefined);
  assert.equal(game.isGameOver(),false);
  move(game,'2:e1','2:f1');
  assert.equal(game.turn(),'w');
});

test('stalemate also eliminates the army under Chess Arena rules',()=>{
  const game=custom({'0:e1':K('w'),'1:a1':K('b'),'2:e1':K('g'),'1:b3':Q('w'),'1:c2':R('w')});
  assert.equal(game.isCheck('b'),false);
  move(game,'0:e1','0:f1');
  assert.deepEqual(game.eliminated(),['b']);
});

test('last army wins and game stops accepting moves',()=>{
  const game=custom({'0:e1':K('w'),'2:a1':K('g'),'2:b2':Q('w'),'2:b4':R('w')},'w',['b']);
  move(game,'0:e1','0:f1');
  assert.deepEqual(game.eliminated(),['b','g']);
  assert.equal(game.winner(),'w');
  assert.equal(game.isGameOver(),true);
  assert.deepEqual(game.moves(),[]);
  assert.throws(()=>move(game,'0:f1','0:g1'),/Game over/);
});

test('clone keeps move history, round, and independent pieces; notation replays',()=>{
  const original=new ThreeChess();
  move(original,'0:c2','0:c4');
  move(original,'1:c2','1:c3');
  const cloned=original.clone();
  const next=cloned.moves({verbose:true})[0];
  cloned.move(next.san);
  assert.equal(original.history().length,2);
  assert.equal(cloned.history().length,3);
  assert.equal(original.turn(),'g');
  const replay=new ThreeChess();
  for(const san of cloned.history()) replay.move(san);
  assert.deepEqual(inventory(replay),inventory(cloned));
  for(const cell of THREE_CELLS) assert.deepEqual(replay.get(cell),cloned.get(cell));
  const p=original.get('0:c4');p.color='g';
  assert.equal(original.get('0:c4').color,'w');
});

test('seeded local game runs 90 turns or ends legitimately, never leaves mover in check',()=>{
  const game=new ThreeChess();let seed=584031;
  for(let turn=0;turn<90&&!game.isGameOver();turn++){
    const moves=game.moves({verbose:true});
    assert.ok(moves.length>0);
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const candidate=moves[seed%moves.length];
    const moved=game.move(candidate);
    assert.equal(moved.color,candidate.color);
    assert.equal(game.isCheck(candidate.color),false);
    for(const side of THREE_SIDES) {
      const remaining=inventory(game).filter(s=>game.get(s).color===side&&game.get(s).type==='k');
      assert.equal(remaining.length,game.eliminated().includes(side)?0:1);
    }
  }
  assert.ok(game.history().length>10);
});

test('one opponent inspection is read-only and legal for its current position; no future en passant forecast',()=>{
  const game=new ThreeChess(),before=JSON.stringify(inventory(game).map(s=>[s,game.get(s)]));
  const options=game.inspectMoves('1:a2');
  assert.deepEqual(options.map(x=>x.to).sort(),['1:a3','1:a4']);
  assert.ok(options.every(x=>x.color==='b'&&x.from==='1:a2'));
  assert.deepEqual(game.inspectMoves('0:a2'),[]);
  assert.deepEqual(game.inspectMoves('2:a4'),[]);
  assert.equal(game.turn(),'w');assert.deepEqual(game.history(),[]);
  assert.equal(JSON.stringify(inventory(game).map(s=>[s,game.get(s)])),before);
  const position=new ThreeChess({pieces:{...kings,'0:a3':P('w'),'1:a3':P('b')},turn:'g',enPassant:{target:'1:a2',pawn:'1:a3',color:'b'}});
  assert.ok(position.inspectMoves('0:a3').every(m=>m.special!=='en-passant'));
});

test('three-board taps inspect only one enemy and preserve capture and selection priority',()=>{
  const {threeBoardTapAction}=mod.exports,game=new ThreeChess();
  assert.deepEqual(threeBoardTapAction(game,null,null,'1:a2'),{kind:'inspect',cell:'1:a2'});
  assert.deepEqual(threeBoardTapAction(game,null,'1:a2','2:a2'),{kind:'inspect',cell:'2:a2'});
  assert.deepEqual(threeBoardTapAction(game,null,'2:a2','2:a2'),{kind:'clear'});
  assert.deepEqual(threeBoardTapAction(game,null,'2:a2','0:a2'),{kind:'select',cell:'0:a2'});
  assert.deepEqual(threeBoardTapAction(game,'0:a2',null,'0:a3'),{kind:'move',from:'0:a2',to:'0:a3'});
  const p=custom({...kings,'0:a2':R('w'),'0:a3':P('b')});
  assert.deepEqual(threeBoardTapAction(p,'0:a2',null,'0:a3'),{kind:'move',from:'0:a2',to:'0:a3'});
  assert.deepEqual(threeBoardTapAction(game,null,'1:a2','0:d4'),{kind:'clear'});
});
