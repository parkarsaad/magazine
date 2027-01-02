/* The hero car's condition: dents where it was hit, and an honest repair on a new run. */
import * as THREE from 'three';
export function bodywork(car){
  const parts=[];
  car.userData.body.traverse(o=>{if(o.isMesh&&o.geometry.attributes.position.count>60){o.geometry=o.geometry.clone();parts.push({mesh:o,clean:o.geometry.attributes.position.array.slice()})}});
  const centre=new THREE.Vector3(),v=new THREE.Vector3();
  return{
    // point is in the car's own space; metal near it is pushed toward the middle
    dent(point,depth){for(const{mesh}of parts){mesh.updateMatrix();const local=point.clone().applyMatrix4(mesh.matrix.clone().invert()),pos=mesh.geometry.attributes.position;centre.set(0,.5,0).applyMatrix4(mesh.matrix.clone().invert());let hit=false;
        for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);const d=v.distanceTo(local);if(d>1.25)continue;
          const push=depth*(1-d/1.25)*(.55+.45*Math.abs(Math.sin(v.x*23+v.z*17+v.y*31)));v.addScaledVector(centre.clone().sub(v).normalize(),push);pos.setXYZ(i,v.x,v.y,v.z);hit=true}
        if(hit){pos.needsUpdate=true;mesh.geometry.computeVertexNormals()}}},
    repair(){for(const{mesh,clean}of parts){mesh.geometry.attributes.position.array.set(clean);mesh.geometry.attributes.position.needsUpdate=true;mesh.geometry.computeVertexNormals()}}}}
