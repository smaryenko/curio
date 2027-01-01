// Fixed foot positions as fractions of the room artwork, resident first, Marcus second.
function romanRoom(id,position,marcus,actorScale) {
  return {resident:{id,position},marcus,actorScale};
}
// Scale follows the local doorway and furniture. Stagger the pair in narrow aisles.
LM.romeRooms = {
  archive:romanRoom('julia',[.68,.49],[.51,.47],1.6),
  warehouse:romanRoom('cassian',[.61,.76],[.445,.635],1.76),
  garden:romanRoom('gardener',[.185,.615],[.33,.65],1.38),
  residence:romanRoom('street-attendant',[.565,.525],[.405,.57],1.68),
  magistrate:romanRoom('aelius',[.61,.585],[.765,.625],1.61)
};
LM.romeInterior = function(block,npc) {
  const layouts = {
    A1: [[.625,.565],[.45,.465],1.73],
    B1: [[.635,.54],[.74,.765],1.31],
    C1: [[.425,.72],[.61,.785],1.58],
    D1: [[.775,.56],[.85,.855],1.76],
    A2: [[.545,.67],[.36,.65],2],
    B2: [[.51,.615],[.335,.675],1.74],
    A3: [[.405,.60],[.56,.655],1.56],
    B3: [[.435,.56],[.595,.64],1.84],
    D3: [[.42,.59],[.59,.62],1.67],
    B4: [[.635,.57],[.735,.86],1.49],
    C4: [[.35,.61],[.525,.705],1.58]
  };
  return romanRoom(npc,...layouts[block]);
};

// Exit targets in artwork coordinates, keyed by source tile, independent of map position.
// Use the open arch, gangway or foreground path where a room has no door.
LM.romeExits = {
  A1:[.30,.16], B1:[.33,.18], C1:[.86,.34], D1:[.83,.19],
  A2:[.34,.20], B2:[.51,.135], C2:[.795,.235], D2:[.60,.14],
  A3:[.50,.195], B3:[.61,.31], C3:[.35,.32], D3:[.44,.21],
  A4:[.61,.22], B4:[.68,.88], C4:[.39,.19], D4:[.54,.165]
};
