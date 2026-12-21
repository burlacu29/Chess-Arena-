export const standardBoardScale=1.1;
export const zenCameraScale=1.12*.79;
// Match the projected Zen grid while keeping the round rooms' cameras fixed.
export const roundRoomBoardScale=standardBoardScale/zenCameraScale;
export const classicBoardScale=roundRoomBoardScale*.95;
// Shared geometry and framing for Classic, Futuristic and Cosmic.
// Radius is measured in board-square units; the centred rim projects to the
// same outline at every orbit angle.
export const roundTableScale=1.26;
export const roundTableRadius=7.65*roundTableScale;
export const roundTableSurfaceRadius=(7.65-.075)*roundTableScale;
export const roundTableTop=-1;
export const roundTableFrameDrop=.165;

export function standardBoardHeight(width:number):number{
  return Math.round((width+2)/1.38-2);
}
