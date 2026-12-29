/**
 * Chess Arena's symmetric 96-cell, three-player variant.
 *
 * Three 8-file × 4-rank sectors join along their inward rank. White, Black,
 * then Green take turns in that order. Ranks 1–4 count from each outer edge.
 * Across an inward seam, the file is mirrored and both components of the
 * movement direction reverse: a rook/bishop can continue its ray into the
 * neighbouring sector. Files a–d join the previous sector and e–h join the
 * next. A diagonal step across the central junction that would also change
 * halves (d↔e) has no unique straight continuation and is not legal. Knights
 * may follow either two-plus-one route through the same topology.
 *
 * Check is evaluated against both opponents, kings are never captured,
 * checkmate or stalemate removes that army on its own turn, and the last
 * surviving army wins. The third player may intervene before a checked
 * army's turn. Pawns turn outward after crossing the seam, promote to a
 * queen on an opponent's outermost rank, and may be captured en passant
 * only on the immediately following turn. Castling uses the usual
 * king/rook restrictions within an army's home rank.
 *
 * This is a local Chess Arena variant, not a claim of a universal 3-player
 * chess ruleset. Each player's starting layout and legal topology are
 * rotationally symmetric; no special moves depend on the chosen room.
 */

export type ThreeSide = 'w' | 'b' | 'g';
export type ThreeCell = string;
export type ThreePieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type ThreePiece = {
  type: ThreePieceType;
  color: ThreeSide;
  /** Has this piece moved? In particular, tracks castling/double-pawn moves. */
  moved?: boolean;
  /** Current inward (+1) or outward (-1) rank direction of a pawn. */
  pawnDir?: 1 | -1;
};
export type ThreeMove = {
  from: ThreeCell;
  to: ThreeCell;
  piece: ThreePieceType;
  color: ThreeSide;
  captured?: ThreePieceType;
  promotion?: 'q';
  san: string;
  /** Non-standard coordinate notation, preserving sector identity. */
  lan: string;
  special?: 'double' | 'en-passant' | 'castle-k' | 'castle-q';
  capturedCell?: ThreeCell;
  pawnDir?: 1 | -1;
};
type Coord = { sector: number; file: number; rank: number };
type Direction = { df: number; dr: number };
type Step = { square: ThreeCell; coord: Coord; direction: Direction };
type EnPassant = { target: ThreeCell; pawn: ThreeCell; color: ThreeSide };
type Position = {
  pieces: Record<ThreeCell, ThreePiece>;
  turn?: ThreeSide;
  eliminated?: ThreeSide[];
  enPassant?: EnPassant | null;
};
type RawMove = Omit<ThreeMove, 'san' | 'lan'>;

const SIDES: readonly ThreeSide[] = ['w', 'b', 'g'];
const BACK_RANK: readonly ThreePieceType[] = ['r','n','b','q','k','b','n','r'];
const FILES = 'abcdefgh';
const CARDINALS: ReadonlyArray<Direction> = [
  {df:1,dr:0},{df:-1,dr:0},{df:0,dr:1},{df:0,dr:-1},
];
const DIAGONALS: ReadonlyArray<Direction> = [
  {df:1,dr:1},{df:1,dr:-1},{df:-1,dr:1},{df:-1,dr:-1},
];
const ALL_DIRECTIONS = [...CARDINALS, ...DIAGONALS];
export const THREE_SIDES = SIDES;
export const THREE_CELLS: readonly ThreeCell[] = [0,1,2].flatMap(sector =>
  Array.from({length:4}, (_,rank) => Array.from(FILES,(_,file)=>cell(sector,file,rank))).flat()
);

function mod3(n:number) { return (n % 3 + 3) % 3; }
function parse(square: ThreeCell): Coord | null {
  const match = /^([012]):([a-h])([1-4])$/.exec(square);
  return match ? {sector:+match[1],file:FILES.indexOf(match[2]),rank:+match[3]-1} : null;
}
function cell(sector:number,file:number,rank:number):ThreeCell {
  return `${sector}:${FILES[file]}${rank + 1}`;
}

/** One cell step, together with the transported direction. */
function step(origin:Coord, direction:Direction):Step | null {
  const file=origin.file+direction.df, rank=origin.rank+direction.dr;
  if(file<0 || file>7 || rank<0 || rank>4) return null;
  let coord:Coord;
  let carried=direction;
  if(rank===4) {
    // At the three-way central junction, a diagonal cannot choose between
    // two different neighbouring sectors. Disallow the ambiguous crossing
    // in both directions. Other seam steps are exactly reversible.
    if((origin.file<4)!==(file<4)) return null;
    coord={sector:mod3(origin.sector+(file>=4?1:-1)),file:7-file,rank:3};
    carried={df:-direction.df,dr:-direction.dr};
  } else coord={sector:origin.sector,file,rank};
  return {square:cell(coord.sector,coord.file,coord.rank),coord,direction:carried};
}

function sameHalf(a:number,b:number) { return (a<4)===(b<4); }
function copyPiece(p:ThreePiece):ThreePiece { return {...p}; }

export class ThreeChess {
  private pieces: Map<ThreeCell,ThreePiece> = new Map();
  private active: ThreeSide[] = [...SIDES];
  private removed: ThreeSide[] = [];
  private side: ThreeSide = 'w';
  private log: ThreeMove[] = [];
  private ep: EnPassant | null = null;

  constructor(position?: Position) {
    if(position) {
      this.removed = [...new Set(position.eliminated ?? [])];
      this.active = SIDES.filter(c => !this.removed.includes(c));
      if(this.active.length===0) throw new Error('A position needs an active player');
      this.side=position.turn??this.active[0];
      if(!this.active.includes(this.side)) throw new Error('Turn belongs to an eliminated player');
      for(const [square,piece] of Object.entries(position.pieces)) {
        if(!parse(square)||!SIDES.includes(piece.color)||!BACK_RANK.includes(piece.type)&&piece.type!=='p')
          throw new Error('Invalid piece or square: '+square);
        if(this.active.includes(piece.color)) this.pieces.set(square,copyPiece(piece));
      }
      this.ep = position.enPassant ? {...position.enPassant} : null;
    } else {
      SIDES.forEach((color,sector)=>{
        BACK_RANK.forEach((type,file)=>{
          this.pieces.set(cell(sector,file,0),{type,color,moved:false});
          this.pieces.set(cell(sector,file,1),{type:'p',color,moved:false,pawnDir:1});
        });
      });
    }
  }

  turn(): ThreeSide { return this.side; }
  get(square: ThreeCell):ThreePiece | undefined {
    const piece=this.pieces.get(square);
    return piece ? copyPiece(piece) : undefined;
  }
  eliminated():ThreeSide[] { return [...this.removed]; }
  winner():ThreeSide|null { return this.active.length===1 ? this.active[0] : null; }
  isGameOver():boolean { return this.active.length<=1; }
  isCheck(side:ThreeSide=this.side):boolean {
    if(!this.active.includes(side)) return false;
    return this.inCheck(side,this.pieces);
  }
  clone():ThreeChess {
    const copy=new ThreeChess({pieces:Object.fromEntries(this.pieces),turn:this.side,eliminated:this.removed,enPassant:this.ep});
    copy.log=this.log.map(m=>({...m}));
    return copy;
  }
  history(options:{verbose:true}): ThreeMove[];
  history(options?:{verbose?:false}): string[];
  history(options?:{verbose?:boolean}): ThreeMove[]|string[];
  history(options?:{verbose?:boolean}): ThreeMove[]|string[] {
    return options?.verbose ? this.log.map(m=>({...m})) : this.log.map(m=>m.san);
  }

  private pawnDirection(piece:ThreePiece, coord:Coord):1|-1 {
    return piece.pawnDir ?? (SIDES[coord.sector]===piece.color?1:-1);
  }

  /** Knight moves consist of a two-cell leg and an orthogonal one-cell leg;
   * near junctions either leg may come first. The carried frame is reversed
   * when crossing a seam. Jump over pieces on the route as in ordinary chess.
   */
  private knightTargets(start:Coord):Set<ThreeCell> {
    const targets=new Set<ThreeCell>();
    for(const long of CARDINALS) for(const sign of [-1,1]) {
      const short:Direction={df:long.dr*sign,dr:long.df*sign};
      for(const legs of [[long,long,short],[short,long,long]]) {
        let c=start, sense=1, last:Step|null=null;
        let ok=true;
        for(const leg of legs) {
          const crossed=step(c,{df:leg.df*sense,dr:leg.dr*sense});
          if(!crossed) {ok=false;break;}
          if(crossed.coord.sector!==c.sector) sense=-sense;
          c=crossed.coord;last=crossed;
        }
        if(ok&&last) targets.add(last.square);
      }
    }
    targets.delete(cell(start.sector,start.file,start.rank));
    return targets;
  }

  /** Targets including an opposed king, used for attack maps. Pinned pieces
   * still attack geometrically, as in ordinary chess king-safety rules.
   */
  private attacksFrom(square:ThreeCell,piece:ThreePiece,board:Map<ThreeCell,ThreePiece>):Set<ThreeCell> {
    const coord=parse(square)!;
    const target=new Set<ThreeCell>();
    if(piece.type==='p') {
      const dr=this.pawnDirection(piece,coord);
      for(const df of [-1,1]) {
        const s=step(coord,{df,dr});
        if(s) target.add(s.square);
      }
    } else if(piece.type==='n') return this.knightTargets(coord);
    else if(piece.type==='k') {
      for(const d of ALL_DIRECTIONS) {
        const s=step(coord,d);
        if(s) target.add(s.square);
      }
    } else {
      const directions=piece.type==='b'?DIAGONALS:piece.type==='r'?CARDINALS:ALL_DIRECTIONS;
      for(const initial of directions) {
        let c=coord,d=initial;
        // A ray must not revisit a square (or loop around the central seam).
        const seen=new Set<ThreeCell>([square]);
        for(let i=0;i<THREE_CELLS.length;i++){
          const s=step(c,d);
          if(!s||seen.has(s.square)) break;
          seen.add(s.square);
          target.add(s.square);
          if(board.has(s.square)) break;
          c=s.coord;d=s.direction;
        }
      }
    }
    return target;
  }

  private attacked(square:ThreeCell,side:ThreeSide,board:Map<ThreeCell,ThreePiece>):boolean {
    for(const [from,piece] of board)
      if(piece.color!==side&&this.active.includes(piece.color)&&this.attacksFrom(from,piece,board).has(square))
        return true;
    return false;
  }
  private inCheck(side:ThreeSide,board:Map<ThreeCell,ThreePiece>):boolean {
    let king:ThreeCell|undefined;
    for(const [square,piece] of board) if(piece.type==='k'&&piece.color===side){king=square;break;}
    return !king || this.attacked(king,side,board);
  }

  private castling(square:ThreeCell,piece:ThreePiece,coord:Coord,board:Map<ThreeCell,ThreePiece>):RawMove[] {
    if(piece.moved||coord.rank!==0||coord.file!==4||SIDES[coord.sector]!==piece.color||this.inCheck(piece.color,board)) return [];
    const moves:RawMove[]=[];
    for(const kingSide of [true,false]){
      const rookFile=kingSide?7:0;
      const rook=board.get(cell(coord.sector,rookFile,0));
      if(!rook||rook.type!=='r'||rook.color!==piece.color||rook.moved) continue;
      const empty=kingSide?[5,6]:[3,2,1];
      if(empty.some(f=>board.has(cell(coord.sector,f,0)))) continue;
      const transit=cell(coord.sector,kingSide?5:3,0);
      const destination=cell(coord.sector,kingSide?6:2,0);
      const mid=new Map(board);mid.delete(square);mid.set(transit,piece);
      if(this.attacked(transit,piece.color,mid)) continue;
      moves.push({from:square,to:destination,piece:'k',color:piece.color,special:kingSide?'castle-k':'castle-q'});
    }
    return moves;
  }

  private pseudo(square:ThreeCell,board:Map<ThreeCell,ThreePiece>,ep:EnPassant|null):RawMove[] {
    const piece=board.get(square);
    const coord=parse(square);
    if(!piece||!coord) return [];
    const moves:RawMove[]=[];
    const create=(to:ThreeCell,pawnDir?:1|-1,special?:RawMove['special'],capturedCell?:ThreeCell)=>{
      const occupant=board.get(capturedCell??to);
      if(occupant&&(occupant.color===piece.color||occupant.type==='k')) return;
      const destination=parse(to)!;
      const promotion=piece.type==='p'&&destination.rank===0&&SIDES[destination.sector]!==piece.color?'q':undefined;
      moves.push({from:square,to,piece:piece.type,color:piece.color,
        ...(occupant?{captured:occupant.type}:{}),...(promotion?{promotion}:{}),
        ...(pawnDir?{pawnDir}:{}),...(special?{special}:{}),...(capturedCell?{capturedCell}:{})});
    };
    if(piece.type==='p'){
      const dr=this.pawnDirection(piece,coord);
      const forward=step(coord,{df:0,dr});
      if(forward&&!board.has(forward.square)){
        create(forward.square,forward.direction.dr as 1|-1);
        if(!piece.moved&&coord.rank===1&&SIDES[coord.sector]===piece.color){
          const double=step(forward.coord,forward.direction);
          if(double&&!board.has(double.square)) create(double.square,double.direction.dr as 1|-1,'double');
        }
      }
      for(const df of [-1,1]){
        const s=step(coord,{df,dr});
        if(!s) continue;
        const enemy=board.get(s.square);
        if(enemy&&enemy.color!==piece.color) create(s.square,s.direction.dr as 1|-1);
        else if(ep&&ep.target===s.square&&ep.color!==piece.color&&!enemy){
          const pawn=board.get(ep.pawn);
          if(pawn?.type==='p'&&pawn.color===ep.color) create(s.square,s.direction.dr as 1|-1,'en-passant',ep.pawn);
        }
      }
    } else {
      for(const to of this.attacksFrom(square,piece,board)) create(to);
      if(piece.type==='k') moves.push(...this.castling(square,piece,coord,board));
    }
    return moves;
  }

  private after(board:Map<ThreeCell,ThreePiece>,move:RawMove):Map<ThreeCell,ThreePiece> {
    const next=new Map(board);
    const old=next.get(move.from)!;
    next.delete(move.from);
    if(move.capturedCell) next.delete(move.capturedCell);
    const piece={...old,type:move.promotion??old.type,moved:true};
    if(piece.type==='p') piece.pawnDir=move.pawnDir??old.pawnDir??1;
    else delete piece.pawnDir;
    next.set(move.to,piece);
    if(move.special==='castle-k'||move.special==='castle-q'){
      const c=parse(move.from)!;
      const kingSide=move.special==='castle-k';
      const rookFrom=cell(c.sector,kingSide?7:0,0),rookTo=cell(c.sector,kingSide?5:3,0);
      const rook=next.get(rookFrom)!;
      next.delete(rookFrom);
      next.set(rookTo,{...rook,moved:true});
    }
    return next;
  }

  private legal(side:ThreeSide,square?:ThreeCell):RawMove[] {
    if(this.isGameOver()) return [];
    const result:RawMove[]=[];
    const candidates=square?[square]:[...this.pieces.keys()];
    for(const origin of candidates){
      if(this.pieces.get(origin)?.color!==side) continue;
      for(const move of this.pseudo(origin,this.pieces,this.ep)){
        if(!this.inCheck(side,this.after(this.pieces,move))) result.push(move);
      }
    }
    return result;
  }

  private notation(move:RawMove):ThreeMove {
    const lan=move.from+(move.captured?'x':'-')+move.to+(move.promotion?'=Q':'');
    const san=move.special==='castle-k'?'O-O':move.special==='castle-q'?'O-O-O':
      (move.piece==='p'?'':move.piece.toUpperCase())+lan+(move.special==='en-passant'?' e.p.':'');
    return {...move,lan,san};
  }

  moves(options:{square?:ThreeCell;verbose:true}):ThreeMove[];
  moves(options?:{square?:ThreeCell;verbose?:false}):string[];
  moves(options?:{square?:ThreeCell;verbose?:boolean}):ThreeMove[]|string[];
  moves(options?:{square?:ThreeCell;verbose?:boolean}):ThreeMove[]|string[] {
    const moves=this.legal(this.side,options?.square).map(m=>this.notation(m));
    return options?.verbose?moves:moves.map(m=>m.san);
  }

  /**
   * Read-only look at one opponent's possible moves on the CURRENT board.
   * This is not a prediction of the position after intervening moves.
   * En passant belongs only to the actual next turn, never to a future preview.
   */
  inspectMoves(square:ThreeCell):ThreeMove[] {
    const piece=this.pieces.get(square);
    if(!piece||piece.color===this.side||this.isGameOver())return [];
    return this.legal(piece.color,square).filter(m=>m.special!=="en-passant").map(m=>this.notation(m));
  }

  private nextSide(previous:ThreeSide):ThreeSide {
    const index=SIDES.indexOf(previous);
    for(let i=1;i<=3;i++){
      const side=SIDES[(index+i)%3];
      if(this.active.includes(side)) return side;
    }
    return previous;
  }

  /** Called after each move: a player receives its turn only if it can
   * legally move. If not, remove that army and keep advancing the cycle.
   */
  private advance(previous:ThreeSide) {
    this.side=this.nextSide(previous);
    while(!this.isGameOver()&&this.legal(this.side).length===0){
      const eliminated=this.side;
      this.active=this.active.filter(c=>c!==eliminated);
      this.removed.push(eliminated);
      for(const [square,piece] of this.pieces) if(piece.color===eliminated) this.pieces.delete(square);
      // An eliminated turn counts as a passed turn for en passant.
      this.ep=null;
      this.side=this.nextSide(eliminated);
    }
    if(this.isGameOver()) this.side=this.active[0];
  }

  move(input:{from:ThreeCell;to:ThreeCell;promotion?:'q'}|string):ThreeMove {
    if(this.isGameOver()) throw new Error('Game over');
    const options=this.legal(this.side).map(m=>this.notation(m));
    const selected=typeof input==='string'
      ?options.find(m=>m.san===input||m.lan===input||m.san.replace(/[+#]$/,'')===input.replace(/[+#]$/,''))
      :options.find(m=>m.from===input.from&&m.to===input.to&&(!input.promotion||!m.promotion||input.promotion===m.promotion));
    if(!selected) throw new Error('Illegal three-player move');
    this.pieces=this.after(this.pieces,selected);
    this.ep=null;
    if(selected.special==='double'){
      const origin=parse(selected.from)!;
      const target=step(origin,{df:0,dr:1})!;
      this.ep={target:target.square,pawn:selected.to,color:selected.color};
    }
    this.advance(selected.color);
    const checked=this.active.some(side=>side!==selected.color&&this.isCheck(side));
    const move={...selected,san:selected.san+(checked?'+':'')};
    this.log.push(move);
    return {...move};
  }
}


// The preview never moves an enemy piece. A legal capture has priority over
// inspection, and only one opponent piece can be inspected at a time.
export type ThreeBoardTapAction={kind:"select"|"inspect"|"clear";cell?:ThreeCell}|{kind:"move";from:ThreeCell;to:ThreeCell};
export function threeBoardTapAction(game:ThreeChess,selected:ThreeCell|null,inspected:ThreeCell|null,cell:ThreeCell):ThreeBoardTapAction{
  if(game.isGameOver()||cell===selected||cell===inspected)return {kind:"clear"};
  const piece=game.get(cell);
  if(piece?.color===game.turn())return {kind:"select",cell};
  if(selected&&game.moves({square:selected,verbose:true}).some(m=>m.to===cell))return {kind:"move",from:selected,to:cell};
  if(piece)return {kind:"inspect",cell};
  if(selected)return {kind:"move",from:selected,to:cell}; // retain illegal-move feedback
  return {kind:"clear"};
}
