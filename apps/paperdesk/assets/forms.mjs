/* Standard AcroForm fields. Field names are treated as data, never object keys or HTML. */
export function describeFields(pdf,lib){
 const form=pdf.getForm(),fields=[];
 for(const field of form.getFields()){
  const info={name:field.getName(),type:"unsupported",value:null,options:[],readOnly:field.isReadOnly(),required:field.isRequired()};
  if(field instanceof lib.PDFTextField){info.type="text";info.value=field.getText()||"";info.maxLength=field.getMaxLength()||0;info.multiline=field.isMultiline();info.password=field.isPassword()}
  else if(field instanceof lib.PDFCheckBox){info.type="checkbox";info.value=field.isChecked()}
  else if(field instanceof lib.PDFRadioGroup){info.type="radio";info.options=field.getOptions();info.value=field.getSelected()||""}
  else if(field instanceof lib.PDFDropdown){info.type="dropdown";info.options=field.getOptions();info.multi=field.isMultiselect();info.editable=field.isEditable();const value=field.getSelected();info.value=info.multi?value:value[0]||""}
  else if(field instanceof lib.PDFOptionList){info.type="list";info.options=field.getOptions();info.multi=field.isMultiselect();const value=field.getSelected();info.value=info.multi?value:value[0]||""}
  fields.push(info);
 }
 return fields;
}
export function normalizeValue(field,value){
 if(!field||field.readOnly||field.type==="unsupported")throw Error("Read-only or unsupported field");
 if(field.type==="text"){
  if(typeof value!=="string"||(field.maxLength&&value.length>field.maxLength))throw Error("Text exceeds field length");
  return value;
 }
 if(field.type==="checkbox"){if(typeof value!=="boolean")throw Error("Invalid checkbox");return value}
 const values=field.multi?value:[value];
 if(!Array.isArray(values)||values.some(v=>typeof v!=="string"||(!field.editable&&v!==""&&!field.options.includes(v))))throw Error("Invalid field choice");
 return field.multi?[...new Set(values.filter(Boolean))]:values[0];
}
export function applyFormEdits(pdf,edits,lib){
 const form=pdf.getForm(),descriptions=describeFields(pdf,lib);
 for(const edit of edits){
  const info=descriptions.find(f=>f.name===edit.name),value=normalizeValue(info,edit.value),field=form.getField(edit.name);
  if(info.type==="text")field.setText(value);
  else if(info.type==="checkbox")value?field.check():field.uncheck();
  else if(info.type==="radio")value?field.select(value):field.clear();
  else if(info.type==="dropdown"||info.type==="list")((Array.isArray(value)?value.length:!!value)?field.select(value):field.clear());
 }
 if(edits.length)form.updateFieldAppearances();
 return form;
}
export function canKeepForm(pages,sources){
 if(!pages.length||!pages[0].sourceId)return false;
 const id=pages[0].sourceId,source=sources.get(id);
 return !!(source?.formFields?.length||source?.formError)&&pages.length===source.pdf.getPageCount()&&pages.every((p,i)=>p.sourceId===id&&p.sourceIndex===i);
}
export function annotationValue(field,annotation,value){
 if(field.type==="checkbox")return value;
 if(field.type==="radio")return value===annotation.buttonValue;
 return value;
}
