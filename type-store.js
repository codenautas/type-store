"use strict";

(function codenautasModuleDefinition(root, name, factory) {
    /* global define */
    /* istanbul ignore next */
    if(typeof root.globalModuleName !== 'string'){
        root.globalModuleName = name;
    }
    /* istanbul ignore next */
    if(typeof exports === 'object' && typeof module === 'object'){
        module.exports = factory();
    }else if(typeof define === 'function' && define.amd){
        define(factory);
    }else if(typeof exports === 'object'){
        exports[root.globalModuleName] = factory();
    }else{
        root[root.globalModuleName] = factory();
    }
    root.globalModuleName = null;
})(/*jshint -W040 */this, 'TypeStore', function() { // eslint-disable-line max-statements
/*jshint +W040 */

/*jshint -W004 */
var TypeStore = {};
/*jshint +W004 */

var likeAr = require('like-ar');  // eslint-disable-line global-require
var bestGlobals = require('best-globals');  // eslint-disable-line global-require
var changing = bestGlobals.changing;
var Big = require('big.js');  // eslint-disable-line global-require
var json4all=require('json4all');  // eslint-disable-line global-require
var jsToHtml = require('js-to-html');  // eslint-disable-line global-require
var html = jsToHtml.html;

TypeStore.type={};

TypeStore.class={};

TypeStore.options={};

TypeStore.i18n={messages:{}, locale:{}};

TypeStore.i18n.messages.en={
    boolean:{
        true:'yes',
        false:'no',
        null:''
    },
};

TypeStore.i18n.messages.es={
    boolean:{
        true:'sí',
        false:'no',
        null:''
    },
};

TypeStore.i18n.locale.en={
    align:'left',
    number:{
        align:'right',
        decimalSeparator:'.',
        milesSeparator:','
    },
    datetime:{
        dateSeparator:'-',
        partsOrder:['month','day','year'],
    }
};

TypeStore.i18n.locale.es=changing(TypeStore.i18n.locale.en,{
    number:{
        decimalSeparator:',',
        milesSeparator:'.'
    },
    datetime:{
        dateSeparator:'/',
        partsOrder:['day','month','year'],
    }
});

var currentLang = 'en';

TypeStore.messages = TypeStore.i18n.messages[currentLang];
TypeStore.locale   = TypeStore.i18n.locale  [currentLang];

Big.prototype.sameValue=function(other){
    if(typeof other === 'number'){
        other = new TypeStore.class.Big(other);
    }
    return other instanceof Big && this.toString() === other.toString();
};

Big.prototype.toSqlString = function toSqlString(){
    return this.toString();
};

Big.prototype.toPostgres = Big.prototype.toSqlString;

TypeStore.class.Big = function TypeStoreBig(x, typeInfo){
    Big.call(this,x);
    //this.typeInfo = typeInfo;
};
TypeStore.class.Big.prototype = Object.create(Big.prototype);
TypeStore.class.Big.prototype.toLiteral=function(){
    return this.toString();
};

function TypeBase(typeInfo){ // eslint-disable-line unicorn/consistent-function-scoping
    this.typeInfo=typeInfo||{};
    this.typeInfo.typeName=this.typeInfo.typeName||this.typeName;
}
TypeBase.prototype.rejectedChar = function rejectedChar(char, position){
    return false;
};
TypeBase.prototype.setTypeInfo = function setTypeInfo(value){
    if(value instanceof Object){
        //value.typeInfo=this;
    }
};
TypeBase.prototype.toHtmlText = function toHtmlText(value){
    return this.toHtml(value).toHtmlText();
};
TypeBase.prototype.toHtml=function toHtml(typedValue){
    if(this.toLocalParts){
        return this.toLocalParts(
            typedValue,
            function Part(part, className, skippable){
                var attr={class:className};
                if(skippable && TypeStore.options.doNotCopyNonCopyables){
                    attr["non-copyable"]=part;
                    part='';
                }
                return html.span(attr, part);
            },
            function Parts(parts, className, otherAttrs){
                var attrs=otherAttrs?changing({class:className},otherAttrs):{class:className};
                return html.span(attrs, parts);
            }
        );
    }else{
        var x=this.toPlainString(typedValue);
        return html.span({class:this.typeName}, x);
    }
};
/* istanbul ignore next */
TypeBase.prototype.toExcelValue=function toExcelValue(typedValue){
    return this.toPlainString(typedValue);
};
/* istanbul ignore next */
TypeBase.prototype.toExcelType=function toExcelType(typedValue){
    return 's';
};
/* istanbul ignore next */
TypeBase.prototype.fromExcelCell=function fromExcelCell(cell){
    return this.fromString(cell.w);
};
TypeStore.findingDefs={
    'text-from-number':{
        isError:false,
        description:{
            en:'a text was expected and what a number shows was used',
            es:'se esperaba un texto y se usó lo que muestra un número'
        }
    },
    'text-from-boolean':{
        isError:false,
        description:{
            en:'a text was expected and what a boolean shows was used',
            es:'se esperaba un texto y se usó lo que muestra un valor lógico'
        }
    },
    'number-from-text':{
        isError:false,
        description:{
            en:'a number was expected and a text with digits was used',
            es:'se esperaba un número y se usó un texto con dígitos'
        }
    },
    'number-from-text-with-dot':{
        isError:false,
        description:{
            en:'a number was expected and a text with "." as decimal separator was used',
            es:'se esperaba un número y se usó un texto con "." como separador decimal'
        }
    },
    'number-from-text-with-comma':{
        isError:false,
        description:{
            en:'a number was expected and a text with "," as decimal separator was used',
            es:'se esperaba un número y se usó un texto con "," como separador decimal'
        }
    },
    'number-not-understood':{
        isError:true,
        description:{
            en:'a number was expected and the text is not a number',
            es:'se esperaba un número y el texto no es un número'
        }
    },
    'number-invalid':{
        isError:true,
        description:{
            en:'a number was expected and the value is not valid for the type of the field',
            es:'se esperaba un número y el valor no es válido para el tipo del campo'
        }
    },
    'boolean-true-from-text':{
        isError:false,
        collectValues:true,
        description:{
            en:'values taken as true',
            es:'valores considerados verdaderos'
        }
    },
    'boolean-false-from-text':{
        isError:false,
        collectValues:true,
        description:{
            en:'values taken as false',
            es:'valores considerados falsos'
        }
    },
    'boolean-not-understood':{
        isError:true,
        collectValues:true,
        description:{
            en:'a yes or a no was expected and these values are not known',
            es:'se esperaba un sí o un no y estos valores no son conocidos'
        }
    },
    'date-from-iso-text':{
        isError:false,
        description:{
            en:'a date was expected and a text with an ISO date (yyyy-mm-dd) was used',
            es:'se esperaba una fecha y se usó un texto con una fecha ISO (aaaa-mm-dd)'
        }
    },
    'date-from-dmy-text':{
        isError:false,
        description:{
            en:'a date was expected and a text with a dd/mm/yyyy date was used',
            es:'se esperaba una fecha y se usó un texto con una fecha dd/mm/aaaa'
        }
    },
    'date-from-mdy-text':{
        isError:false,
        description:{
            en:'a date was expected and a text with a mm/dd/yyyy date was used',
            es:'se esperaba una fecha y se usó un texto con una fecha mm/dd/aaaa'
        }
    },
    'date-from-text-with-serial':{
        isError:false,
        description:{
            en:'a date was expected and a text with the serial number of a date was used',
            es:'se esperaba una fecha y se usó un texto con el número de serie de una fecha'
        }
    },
    'date-invalid':{
        isError:true,
        description:{
            en:'a date was expected and the text is not a date',
            es:'se esperaba una fecha y el texto no es una fecha'
        }
    },
    'interval-from-text':{
        isError:false,
        description:{
            en:'an interval was expected and a text was used',
            es:'se esperaba un intervalo y se usó un texto'
        }
    },
    'interval-not-understood':{
        isError:true,
        description:{
            en:'an interval was expected and the text is not an interval',
            es:'se esperaba un intervalo y el texto no es un intervalo'
        }
    },
    'interval-invalid':{
        isError:true,
        description:{
            en:'an interval was expected and the value is not valid',
            es:'se esperaba un intervalo y el valor no es válido'
        }
    },
    'timestamp-from-text':{
        isError:false,
        description:{
            en:'a date with its time was expected and a text was used',
            es:'se esperaba una fecha con hora y se usó un texto'
        }
    },
    'timestamp-invalid':{
        isError:true,
        description:{
            en:'a date with its time was expected and the text is not one',
            es:'se esperaba una fecha con hora y el texto no lo es'
        }
    },
    'time-from-text':{
        isError:false,
        description:{
            en:'a time was expected and a text was used',
            es:'se esperaba una hora y se usó un texto'
        }
    },
    'time-from-date-with-time':{
        isError:false,
        description:{
            en:'a time was expected and only the time of a date with its time was used',
            es:'se esperaba una hora y se usó solo la hora de una fecha con hora'
        }
    },
    'time-invalid':{
        isError:true,
        description:{
            en:'a time was expected and the value is not a time',
            es:'se esperaba una hora y el valor no es una hora'
        }
    },
    'value-invalid':{
        isError:true,
        description:{
            en:'the value is not valid for the type of the field',
            es:'el valor no es válido para el tipo del campo'
        }
    }
};
Object.keys(TypeStore.i18n.messages).forEach(function(lang){
    var findings = {};
    Object.keys(TypeStore.findingDefs).forEach(function(code){
        findings[code] = TypeStore.findingDefs[code].description[lang];
    });
    TypeStore.i18n.messages[lang].findings = findings;
});
TypeStore.options.maxFindingCases=1;
TypeStore.options.maxFindingValues=20;
TypeStore.options.booleanTexts={
    true:['sí','si','s','y','yes','true','t','verdadero','v','1','-1','da','да','ano','oui','sim','ja','evet'],
    false:['no','n','false','f','falso','0','2','non','nein','nao','não','net','нет','nee','nie']
};
/**
 * @typedef {{v:string|number|boolean|null, w:string}} XlsxNowCell
 * @typedef {{cell:XlsxNowCell, address?:string, message?:string}} FindingCase
 * @typedef {{count:number, cases:FindingCase[], values?:string[]}} Finding
 * @typedef {keyof typeof TypeStore.findingDefs} FindingCode
 * @typedef {Partial<Record<FindingCode, Finding>>} Findings
 */

/**
 * @param {Findings|null|undefined} findings
 * @param {FindingCode} code
 * @param {XlsxNowCell} cell
 * @param {string} [address]
 * @param {string} [message]
 */
function addFinding(findings, code, cell, address, message){
    if(findings == null){
        return;
    }
    var collectValues = TypeStore.findingDefs[code].collectValues;
    if(!findings[code]){
        findings[code]={count:0, cases:[]};
        if(collectValues){
            findings[code].values=[];
        }
    }
    var finding = findings[code];
    finding.count++;
    if(finding.cases.length<TypeStore.options.maxFindingCases){
        var findingCase = {cell:cell, address:address};
        if(message != null){
            findingCase.message = message;
        }
        finding.cases.push(findingCase);
    }
    if(collectValues){
        var text = cell.w.trim();
        if(finding.values.length<TypeStore.options.maxFindingValues && !finding.values.includes(text)){
            finding.values.push(text);
        }
    }
}
function findingError(code, cell){
    var err = new TypeError('type-store: '+TypeStore.messages.findings[code]+': '+cell.w);
    err.findingCode = code;
    return err;
}
TypeStore.findingsHaveErrors=function findingsHaveErrors(findings){
    return Object.keys(findings).some(function(code){
        return TypeStore.findingDefs[code].isError;
    });
};
function numberFromTextWarningCode(text){ // eslint-disable-line unicorn/consistent-function-scoping
    if(text.includes(',')){
        return 'number-from-text-with-comma';
    }
    if(text.includes('.')){
        return 'number-from-text-with-dot';
    }
    return 'number-from-text';
}
/**
 * With findings, a cell that has no value is collected as an error and gives null; without findings, it throws.
 * @param {XlsxNowCell} cell
 * @param {Findings|null} [findings]
 * @param {string} [address]
 */
TypeBase.prototype.fromXlsxNowCell=function fromXlsxNowCell(cell, findings, address){
    if(findings == null){
        return this.convertXlsxNowCell(cell, findings, address);
    }
    try{
        return this.convertXlsxNowCell(cell, findings, address);
    }catch(err){
        if(err.findingCode){
            addFinding(findings, err.findingCode, cell, address);
        }else{
            addFinding(findings, this.xlsxNowInvalidCode, cell, address, err.message);
        }
        return null;
    }
};
/** @type {FindingCode} */
TypeBase.prototype.xlsxNowInvalidCode='value-invalid';
/**
 * @param {XlsxNowCell} cell
 * @param {Findings|null} [findings]
 * @param {string} [address]
 * @throws {TypeError} when the cell has no value
 */
TypeBase.prototype.convertXlsxNowCell=function convertXlsxNowCell(cell, findings, address){
    var value = this.fromString(cell.w);
    if(typeof cell.v === 'number' || typeof cell.v === 'boolean'){
        addFinding(findings, 'text-from-'+typeof cell.v, cell, address);
    }
    return value;
};
TypeBase.prototype.toPlainJson=function toPlainJson(typedValue){
    return this.toPlainString(typedValue);
};
TypeBase.prototype.fromPlainJson=function fromPlainJson(textOrNumberOrBoolean){
    // para Number y Boolean se redefinirán en sus propios tipos
    return this.fromString(textOrNumberOrBoolean);
};
TypeBase.prototype.typedControlName='FROM:type-store';
/* istanbul ignore next */
TypeBase.prototype.isValidTypedData=function isValidTypedData(typedData){
    throw new Error('isValidTypedData not defined for type '+this.constructor.name)
};
TypeBase.prototype.whyTypedDataIsInvalid=function whyTypedDataIsInvalid(typedData){
    if(!this.isValidTypedData(typedData)){
        return 'not a '+this.typeName+' in input';
    }
    return null;
};
TypeBase.prototype.validateTypedData=function validateTypedData(typedData){
    var why=this.whyTypedDataIsInvalid(typedData);
    if(why){
        throw new Error(why);
    }
    return true;
};
TypeBase.prototype.toLocalString=function toLocalString(typedValue){
    if(this.toLocalParts){
        return this.toLocalParts(
            typedValue,
            function Part(part, className, skippable){
                if(skippable && TypeStore.options.doNotOutputNonCopyables){
                    return '';
                }
                return part;
            },
            function Parts(parts){return parts.join('');}
        );
    }else{
        return this.toPlainString(typedValue);
    }
};
TypeBase.prototype.fromLocalString=function fromLocalString(textWithLocalValue){
    return this.fromString(textWithLocalValue);
};
TypeBase.prototype.fromUserInput=function fromUserInput(textWithUserInput){
    return this.fromLocalString(textWithUserInput);
};
TypeBase.prototype.isValidLocalString=function isValidLocalString(textWithLocalValue){
    try{
        var typedValue = this.fromLocalString(textWithLocalValue);
        this.validateTypedData(typedValue);
        return true;
    }catch(err){
        // an invalid local string is reported as false, not as an error
        return false;
    }
};
/* istanbul ignore next */
TypeBase.prototype.getDomFixtures=function getDomFixtures(){
    return [
        {tagName:'div', attributes:{}},
        {tagName:'input', attributes:{type:'text'}}
    ];
};
TypeBase.prototype.emptyValue=null;
Object.defineProperty(TypeBase.prototype, 'align', {
    get: function(){ return TypeStore.locale.align; }
});

TypeStore.type.boolean = function TypeBoolean(){ TypeBase.apply(this, arguments); };
TypeStore.type.boolean.prototype = Object.create(TypeBase.prototype);
TypeStore.type.boolean.prototype.typeDbPg='boolean';
TypeStore.type.boolean.prototype.typedControlName='boolean';
TypeStore.type.boolean.prototype.pgSpecialParse=false;
TypeStore.type.boolean.prototype.toPlainString=function toPlainString(typedValue){
    return typedValue+'';
};
TypeStore.type.boolean.prototype.fromString=function fromString(textWithValue){
    var falseInitials={'n':true,'N':true,'0':true,'2':true,'F':true,'f':true,'\u043d':true,'\u041d':true,'\u0147':true,'\u0148':true};
    return textWithValue && textWithValue.trim()?!falseInitials[textWithValue.trim()[0]]:null;
};
TypeStore.type.boolean.prototype.toLocalString=function toLocalString(typedValue){
    return TypeStore.messages.boolean[typedValue];
};
TypeStore.type.boolean.prototype.fromExcelCell=function fromExcelCell(cell){
    return this.fromString(cell.w);
};
TypeStore.type.boolean.prototype.convertXlsxNowCell=function convertXlsxNowCell(cell, findings, address){
    if(typeof cell.v === 'boolean'){
        return cell.v;
    }
    var text = cell.w.trim().toLowerCase();
    if(text === ''){
        return null;
    }
    if(TypeStore.options.booleanTexts.true.includes(text)){
        addFinding(findings, 'boolean-true-from-text', cell, address);
        return true;
    }
    if(TypeStore.options.booleanTexts.false.includes(text)){
        addFinding(findings, 'boolean-false-from-text', cell, address);
        return false;
    }
    throw findingError('boolean-not-understood', cell);
};
TypeStore.type.boolean.prototype.toPlainJson=function toPlainJson(typedValue){
    return typedValue;
};
TypeStore.type.boolean.prototype.fromPlainJson=function fromPlainJson(textOrNumberOrBoolean){
    return textOrNumberOrBoolean;
};
TypeStore.type.boolean.prototype.toHtml=function toHtmlBoolean(typedValue){
    return html.span({"class": "boolean"},[html.span({"class": "boolean-"+typedValue},this.toLocalString(typedValue))]);
};
TypeStore.type.boolean.prototype.isValidTypedData=function isValidTypedData(typedData){
    return typedData==null || typeof typedData === 'boolean';
};

TypeStore.type.text = function TypeText(typeInfo){ TypeBase.apply(this, arguments); };
TypeStore.type.text.prototype = Object.create(TypeBase.prototype);
TypeStore.type.text.prototype.typeDbPg='text';
TypeStore.type.text.prototype.typedControlName='text';
TypeStore.type.text.prototype.pgSpecialParse=false;
TypeStore.type.text.prototype.toPlainString=function toPlainString(typedValue){
    return typedValue;
};
TypeStore.type.text.prototype.fromString=function fromString(textWithValue){
    return textWithValue;
};
TypeStore.type.text.postInputs={
    upperWithoutDiacritics:function toUpperWithoutDiacritics(textWithValue){
        return textWithValue.toUpperCase()
            .replace(/[áÁàÀ]/g,'A')
            .replace(/[éÉèÈ]/g,'E')
            .replace(/[íÍìÌ]/g,'I')
            .replace(/[óÓòÒ]/g,'O')
            .replace(/[úÚùÙüÜ]/g,'U')
            .replace(/ñ/g,'Ñ')
            .replace(/[^A-Z0-9_]/g,'_');
    },
    upperSpanish:function upperSpanish(textWithValue){
        return textWithValue.toLocaleUpperCase();
    },
    parseDecimal:function parseDecimal(textWithValue){
        var typeDecimal = TypeStore.typerFrom({typeName:'decimal'});
        try{
            var value = typeDecimal.fromString(textWithValue);
            if(Number.isNaN(value)){
                throw new Error('NaN value');
            }else{
                return value.toString();
            }
        }catch(err){
            // a text that is not a decimal number is converted to null
            return null
        }
    }
};
TypeStore.type.text.prototype.fromLocalString=function fromLocalString(textWithValue){
    if(this.typeInfo.toUpperWithoutDiacritics){
        return TypeStore.type.text.postInputs.upperWithoutDiacritics(textWithValue);
    }
    if(this.typeInfo.postInput){
        return TypeStore.type.text.postInputs[this.typeInfo.postInput](textWithValue);
    }
    return textWithValue;
};
TypeStore.type.text.prototype.toHtml=function toHtmlText(typedValue){
    var answer=typedValue;
    if(typedValue===''){
        answer=html.span({"class": "text-empty"});
    }
    if(typedValue==null){
        answer=html.span({"class": "text-null"});
    }
    return html.span({"class": "text"}, answer);
};
TypeStore.type.text.prototype.rejectedChar = function rejectedChar(char, position){
    return !!this.typeInfo.acceptedChars && !this.typeInfo.acceptedChars.test(char);
};
TypeStore.type.text.prototype.isValidTypedData=function isValidTypedData(typedData){
    return this.whyTypedDataIsInvalid(typedData)==null;
};
TypeStore.type.text.prototype.whyTypedDataIsInvalid=function isValidTypedData(typedData){
    if(typedData==null || typeof typedData === 'string'){
        if(!this.typeInfo.allowEmptyText && typedData===''){
            return 'text cannot be empty';
        }else{
            return null;
        }
    }
    return 'not a text in input';
};
Object.defineProperty(TypeStore.type.text.prototype, 'emptyValue',{
    get:function(){ return this.typeInfo.allowEmptyText && 'nullable' in this.typeInfo && !this.typeInfo.nullable?'':null; }
});

TypeStore.typeNumber = function TypeNumber(){ TypeBase.apply(this, arguments); };
TypeStore.typeNumber.prototype = Object.create(TypeBase.prototype);
TypeStore.typeNumber.prototype.typedControlName='number';
TypeStore.typeNumber.prototype.rejectedChar=function rejectedChar(char, position){
    return (
        !(/\d/.test(char)) &&
        (char!=='.' || this.isInteger) &&
        (char!==TypeStore.locale.number.decimalSeparator || this.isInteger) &&
        (char!=='-' || this.minValue>=0)
    )===true;
};
TypeStore.typeNumber.prototype.pgSpecialParse=false;
TypeStore.typeNumber.prototype.inexactNumber=true;
TypeStore.typeNumber.prototype.pg_OID=701;
TypeStore.typeNumber.prototype.toPlainString=function toPlainString(typedValue){
    return typedValue.toString();
};
TypeStore.typeNumber.prototype.toPlainJson=function toPlainJson(typedValue){
    return typedValue;
};
TypeStore.typeNumber.prototype.fromPlainJson=function fromPlainJson(textOrNumberOrBoolean){
    return textOrNumberOrBoolean;
};
TypeStore.typeNumber.prototype.toLocalParts=function toLocalParts(typedValue,fPart,fParts){
    var str = this.toPlainString(typedValue);
    var rta = [];
    str.replace(/^([-+]?[0-9 ]+)((\.)([0-9 ]*))?$/, function(str, left, dotPart, dot, decimals){
        left.replace(/^([-+]?)(\d\d?\d?)((\d\d\d)*)$/, function(str, sign, prefix, triplets){
            if (sign === '-') {
                rta.push(fPart(sign,"number-sign"));
            }
            rta.push(fPart(prefix,"number-miles"));
            triplets.replace(/\d\d\d/g,function(triplet,a,b,c){
                rta.push(fPart(TypeStore.locale.number.milesSeparator,"number-separator",true), fPart(triplet,"number-miles"));
            });
        });
        if(dot){
            rta.push(fPart(TypeStore.locale.number.decimalSeparator,"number-dot"));
        }
        if(decimals){
            rta.push(fPart(decimals,"number-decimals"));
        }
    });
    return fParts(rta, "number", {"number-sign":typedValue>0?"positive":typedValue<0?"negative":"zero"}); // eslint-disable-line sonarjs/no-nested-conditional
};
TypeStore.typeNumber.prototype.isValidTypedData=function isValidTypedData(typedData){
    return typedData==null || typeof typedData === 'number' || typedData instanceof Big;
};
TypeStore.typeNumber.prototype.fromLocalString=function fromLocalString(textWithLocalValue){
    return this.fromString(textWithLocalValue.replace(new RegExp("\\"+TypeStore.locale.number.milesSeparator.split('').join('\\'),'g'),''));
};
TypeStore.typeNumber.prototype.fromUserInput=function fromUserInput(textWithUserInput){
    return this.fromString(
        TypeStore.locale.number.decimalSeparator === '.' ? textWithUserInput:textWithUserInput.replace(/[.]/,TypeStore.locale.number.decimalSeparator)
    );
};

TypeStore.typeNumber.prototype.toExcelValue=function toExcelValue(typedValue){
    return typedValue;
};

TypeStore.typeNumber.prototype.toExcelType=function toExcelType(typedValue){
    return 'n';
};
TypeStore.typeNumber.prototype.convertXlsxNowCell=function convertXlsxNowCell(cell, findings, address){
    if(typeof cell.v === 'number'){
        return this.fromString(cell.v);
    }
    var value = this.fromString(cell.w);
    if(Number.isNaN(value)){
        throw findingError('number-not-understood', cell);
    }
    if(value != null){
        addFinding(findings, numberFromTextWarningCode(cell.w), cell, address);
    }
    return value;
};
TypeStore.typeNumber.prototype.xlsxNowInvalidCode='number-invalid';
//TypeStore.typeNumber.prototype.getDomFixtures = function getDomFixtures(){
//    return TypeBase.prototype.getDomFixtures.call(this).concat({tagName:'input', attributes:{type:'number'}});
//}
Object.defineProperty(TypeStore.typeNumber.prototype, 'align', {
    get: function(){ return TypeStore.locale.number.align; }
});

TypeStore.type.double = function TypeDouble(){ TypeStore.typeNumber.apply(this, arguments); };
TypeStore.type.double.prototype=Object.create(TypeStore.typeNumber.prototype);
TypeStore.type.double.prototype.typeDbPg='double precision';
TypeStore.type.double.prototype.fromString=function fromString(textWithNumber){
    var answer = Number(textWithNumber);
    if(Number.isNaN(answer) && typeof textWithNumber === "string" && /^\s*\d+,\d+\s*$/.test(textWithNumber)){
        return Number(textWithNumber.replace(',','.'));
    }else{
        return answer;
    }
};

TypeStore.type.hugeint = function TypeHugint(){ TypeStore.typeNumber.apply(this, arguments); };
TypeStore.type.hugeint.prototype=Object.create(TypeStore.typeNumber.prototype);
TypeStore.type.hugeint.prototype.maxBig= 1000000000000000;
TypeStore.type.hugeint.prototype.minBig=-1000000000000000;
TypeStore.type.hugeint.prototype.isInteger=true;
TypeStore.type.hugeint.prototype.typeDbPg='numeric(1000)';
TypeStore.type.hugeint.prototype.pgSpecialParse=false; // numeric(1000) arrives as OID 1700, parsed by decimal; hugeint has no OID of its own (it would inherit 701, double precision, from typeNumber)
// TypeStore.type.hugeint.prototype.pg_OID:1700,
TypeStore.type.hugeint.prototype.fromString=function fromString(textWithHugeInt){
    var self = this; // eslint-disable-line unicorn/no-this-assignment
    if(textWithHugeInt == null){
        return null;
    }
    if(typeof textWithHugeInt === 'number'){
        if(!Number.isInteger(textWithHugeInt)){
            throw new TypeError("type-store: invalid integer");
        }
        textWithHugeInt = String(textWithHugeInt);
    }
    var text = String(textWithHugeInt).trim();
    if(text === ''){
        return null;
    }
    // only an optional sign and decimal digits: Number() would also accept "1.5", "0x10" or "1e3"
    if(!/^[-+]?\d+$/.test(text)){
        throw new TypeError("type-store: invalid integer");
    }
    text = text.replace(/^\+/, '');
    var number = Number(text);
    if('maxValue' in self && number>self.maxValue || 'minValue' in self && number<self.minValue){
        throw new TypeError("type-store: value out of range");
    }
    if(number<self.minBig || number>self.maxBig){
        number = new TypeStore.class.Big(text, self.typeName);
    }
    self.setTypeInfo(number);
    return number;
};
TypeStore.type.hugeint.prototype.isValidTypedData=function isValidTypedData(typedData){
    return typedData==null || Number.isInteger(typedData) || typedData instanceof Big && typedData.round().eq(typedData);
};
TypeStore.type.hugeint.prototype.toPlainJson=TypeBase.prototype.toPlainJson;
TypeStore.type.hugeint.prototype.fromPlainJson=TypeBase.prototype.fromPlainJson;
TypeStore.type.integer=function TypeInteger(){ TypeStore.type.hugeint.apply(this,arguments); };
TypeStore.type.integer.prototype=Object.create(TypeStore.type.hugeint.prototype);
TypeStore.type.integer.prototype.maxValue= 2147483647;
TypeStore.type.integer.prototype.minValue= -2147483648;
TypeStore.type.integer.prototype.typeDbPg='integer';
TypeStore.type.integer.prototype.pgSpecialParse=false;
TypeStore.type.integer.prototype.pg_OID=23;

TypeStore.type.bigint=function TypeBigint(){ TypeStore.type.hugeint.apply(this,arguments); };
TypeStore.type.bigint.prototype=Object.create(TypeStore.type.hugeint.prototype);
TypeStore.type.bigint.prototype.maxValue= 9_223_372_036_854_775_807; // eslint-disable-line no-loss-of-precision -- the maximum of a bigint; as a Number it rounds to 2^63
TypeStore.type.bigint.prototype.minValue= -9_223_372_036_854_775_808;
TypeStore.type.bigint.prototype.typeDbPg='bigint';
TypeStore.type.bigint.prototype.pg_OID=20;
TypeStore.type.bigint.prototype.pgSpecialParse=true; // int8 (OID 20) arrives as text

TypeStore.type.decimal=function TypeDecimal(){ TypeStore.typeNumber.apply(this,arguments); };
TypeStore.type.decimal.prototype=Object.create(TypeStore.typeNumber.prototype);
TypeStore.type.decimal.prototype.maxBigLength= 10;
TypeStore.type.decimal.prototype.typeDbPg='numeric';
TypeStore.type.decimal.prototype.typedControlName='number';
TypeStore.type.decimal.prototype.pgSpecialParse=true;
TypeStore.type.decimal.prototype.pg_OID=1700;
TypeStore.type.decimal.prototype.fromString= function fromString(textWithValue){
    var self = this; // eslint-disable-line unicorn/no-this-assignment
    var number = Number(textWithValue);
    if (Number.isNaN(number) && typeof textWithValue === "string") {
        textWithValue = textWithValue.replace(',','.');
        number = Number(textWithValue);
    }
    if(typeof textWithValue!=="string" ||
      textWithValue.length>self.maxBigLength ||
      !/\./.test(textWithValue) && number.toString()!==textWithValue
    ){
        number = new TypeStore.class.Big(textWithValue, self);
    }
    self.setTypeInfo(number);
    return number;
};
TypeStore.type.decimal.prototype.fromExcelCell=function fromExcelCell(cell){
    return cell.v!=null?(cell.t === 'n')?this.fromString(cell.v):cell.v.replace(/,/g, '.'):null; // eslint-disable-line sonarjs/no-nested-conditional
};
TypeStore.type.decimal.prototype.convertXlsxNowCell=function convertXlsxNowCell(cell, findings, address){
    if(cell.v == null){
        return null;
    }
    if(typeof cell.v === 'number'){
        return this.fromString(cell.v);
    }
    var value = cell.v.replace(/,/g, '.');
    if(Number.isNaN(Number(value))){
        throw findingError('number-not-understood', cell);
    }
    addFinding(findings, numberFromTextWarningCode(cell.v), cell, address);
    return value;
};
TypeStore.type["ARRAY:text"] = function TypeArrayText(){ TypeBase.apply(this, arguments); };
TypeStore.type["ARRAY:text"].prototype = Object.create(TypeBase.prototype);
TypeStore.type["ARRAY:text"].prototype.typeDbPg='text[]';
TypeStore.type["ARRAY:text"].prototype.isValidTypedData=function isValidTypedData(typedData){
    return this.whyTypedDataIsInvalid(typedData)==null;
};
TypeStore.type["ARRAY:text"].prototype.whyTypedDataIsInvalid=function whyTypedDataIsInvalid(anyValue){
    if(anyValue!=null){
        if(!Array.isArray(anyValue)){
            return "Non an Array in type-store ARRAY:text";
        }else{
            return anyValue.reduce(function(accum, anyElement, i){
                if(accum){
                    return accum;
                }
                if(typeof anyElement!=='string'){
                    return "Non a string in type-store ARRAY:text["+i+"]";
                }else{
                    return null;
                }
            },null);
        }
    }
    return null;
};
TypeStore.type["ARRAY:text"].prototype.fromString=function fromString(stringWithArrayText){
    return stringWithArrayText.split(';').map(function(text){ return text.trim(); });
};
TypeStore.type["ARRAY:text"].prototype.toPlainString=function toPlainString(typedValue){
    return typedValue.join(';');
};
TypeStore.type["ARRAY:text"].prototype.toHtml=function toHtmlArray(typedValue){
    var x=[];
    typedValue.forEach(function(element, i){
        if(i){
            x.push(html.span({class:'array-separator'},';'));
        }
        x.push(html.span({class:'array-element'},element));
    });
    return html.span({class:'array'}, x);
};

TypeStore.type.jsonb = function TypeArrayJsonb(){ TypeBase.apply(this, arguments); };
TypeStore.type.jsonb.prototype = Object.create(TypeBase.prototype);
TypeStore.type.jsonb.prototype.typeDbPg='jsonb';
TypeStore.type.jsonb.prototype.pgSpecialParse=true;
TypeStore.type.jsonb.prototype.pg_OID=3802;
TypeStore.type.jsonb.prototype.fromString=function fromString(stringWithJsonb){
    return JSON.parse(stringWithJsonb);
};
TypeStore.type.jsonb.prototype.isValidTypedData=function isValidTypedData(object){
    return object===null || object instanceof Object;
};
TypeStore.type.jsonb.prototype.toPlainString=function toPlainString(typedValue){
    return JSON.stringify(typedValue);
};

TypeStore.type.jsonb.prototype.toExcelValue = function toExcelValue(typedValue) {
    var str = typeof typedValue === 'object' ? JSON.stringify(typedValue) : String(typedValue);
    // 1. Limpiar caracteres de control ASCII invisibles que corrompen el XML de Excel
    str = str.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');  // eslint-disable-line no-control-regex
    // 2. Si el JSON supera el límite de celda de Excel (32,767 caracteres), truncar
    if (str.length > 32000) {
        str = str.substring(0, 32000);
    }
    return str;
};
TypeStore.type.jsonb.prototype.toHtml=function toHtml(typedValue){
    var innerPart;
    var self=this; // eslint-disable-line unicorn/no-this-assignment
    if(Array.isArray(typedValue)){
        innerPart=[html.span({class:'json-array-delimiter'},'[')];
        typedValue.forEach(function(element,i){
            if(i){
                innerPart.push(html.span({class:'json-array-separator'},','));
            }
            innerPart.push(html.span({class:'json-array-element'},self.toHtml(element)));
        });
        innerPart.push(html.span({class:'json-array-delimiter'},']'));
        return html.span({class:'json-array'},innerPart);
    }else if(typedValue instanceof Object){
        innerPart=[html.span({class:'json-object-delimiter'},'{')];
        var i=0;
        likeAr(typedValue).forEach(function(element,key){
            if(i++){
                innerPart.push(html.span({class:'json-object-separator'},','));
            }
            innerPart.push(
                html.span({class:'json-object-key'},JSON.stringify(key)),
                html.span({class:'json-object-separator'},':'),
                html.span({class:'json-object-element'},self.toHtml(element))
            );
        });
        innerPart.push(html.span({class:'json-object-delimiter'},'}'));
        return html.span({class:'json-object'},innerPart);
    }else if(typedValue==null){
        return html.span({class:'json-null'},'null');
    }else{
        return html.span({class:'json-'+typeof typedValue},JSON.stringify(typedValue));
    }
};

TypeStore.type.jsona = function TypeArrayJsonA(){ TypeStore.type.jsonb.apply(this, arguments); };
TypeStore.type.jsona.prototype = Object.create(TypeStore.type.jsonb.prototype);
TypeStore.type.jsona.prototype.typeDbPg='json';
TypeStore.type.jsona.prototype.pg_OID=114;

TypeStore.type.date = function TypeDate(){ TypeBase.apply(this, arguments); };
TypeStore.type.date.prototype = Object.create(TypeBase.prototype);
TypeStore.type.date.prototype.typeDbPg='date';
TypeStore.type.date.prototype.fromString=function fromString(text){
    return bestGlobals.date.iso(text);
};
TypeStore.type.date.prototype.fromExcelCell=function fromExcelCell(cell){
    if (cell.v && cell.t === 's' && isNaN(cell.v)) { // eslint-disable-line unicorn/prefer-number-properties -- the text is converted to a number on purpose
        try{
            if(/^\d{3,}-\d{1,2}-\d{1,2}$/.test(cell.v)){
                return bestGlobals.date.iso(cell.v);
            }
            return this.fromLocalString(cell.v);
        }catch(err){
            err.message+= ' ' + cell.v;
            throw err;
        }
    }
    /*
    Ojo con: https://www.npmjs.com/package/xlsx#utility-functions

    Epochs: 1900 and 1904 (click to show)
    Excel supports two epochs (January 1 1900 and January 1 1904), see "1900 vs. 1904 Date System" article.
    The workbook's epoch can be determined by examining the workbook's wb.Workbook.WBProps.date1904 property:

    !!(((wb.Workbook||{}).WBProps||{}).date1904)

    */
    return cell.v!=null?bestGlobals.date.ymd(1899,12,31).add({days: cell.v-(cell.v>60?1:0)}):null;
};
TypeStore.type.date.prototype.xlsxNowInvalidCode='date-invalid';
TypeStore.type.date.prototype.convertXlsxNowCell=function convertXlsxNowCell(cell, findings, address){
    if(cell.v == null){
        return null;
    }
    if(typeof cell.v === 'string' && isNaN(cell.v)){ // eslint-disable-line unicorn/prefer-number-properties -- the text is converted to a number on purpose
        try{
            if(/^\d{3,}-\d{1,2}-\d{1,2}$/.test(cell.v)){
                var isoDate = bestGlobals.date.iso(cell.v);
                addFinding(findings, 'date-from-iso-text', cell, address);
                return isoDate;
            }
            var localDate = this.fromLocalString(cell.v);
            var order = TypeStore.locale.datetime.partsOrder.map(function(partName){ return partName[0]; }).join('');
            addFinding(findings, 'date-from-'+order+'-text', cell, address);
            return localDate;
        }catch(err){
            err.message+= ' ' + cell.v;
            throw err;
        }
    }
    if(typeof cell.v === 'string'){
        addFinding(findings, 'date-from-text-with-serial', cell, address);
    }
    // the serial counts the days from 1899-12-31 and counts 1900-02-29, a day that never was
    return bestGlobals.date.ymd(1899,12,31).add({days: cell.v-(cell.v>60?1:0)});
};
TypeStore.type.date.prototype.isValidTypedData=function isValidTypedData(typedData){
    return this.whyTypedDataIsInvalid(typedData)==null;
};
TypeStore.type.date.prototype.whyTypedDataIsInvalid=function whyTypedDataIsInvalid(object){
    if(object==null){
        return null;
    }
    if(!(object instanceof Date)){
        return 'Not a date in input';
    }
    if(!object.isRealDate){
        return 'Not a real date in input';
    }
    return null;
};
TypeStore.type.date.prototype.toPlainString=function toPlainString(typedValue){
    return typedValue.toYmd();
};
TypeStore.type.date.prototype.toExcelValue=function toExcelValue(typedValue){
    return typedValue;
};
TypeStore.type.date.prototype.toExcelType=function toExcelType(typedValue){
    return 'd';
};
TypeStore.type.date.prototype.toLocalParts=function toLocalParts(typedValue, fPart, fParts){
    var attrs = {};
    var today = bestGlobals.date.today();
    var partData={day:typedValue.getDate(),month:typedValue.getMonth()+1,year:typedValue.getFullYear()};
    if (Math.floor(today.getFullYear()/100) === Math.floor(typedValue.getFullYear()/100)) {
        attrs["current-century"]=true;
    }
    if (today.getFullYear() === typedValue.getFullYear()) {
        attrs["current-year"]=true;
        if (today.getMonth() === typedValue.getMonth()) {
            attrs["current-month"]=true;
            if (today.getDate() === typedValue.getDate()) {
                attrs["current-day"]=true;
            }
        }
    }
    if(TypeStore.options.withDateDowAttr){
        attrs["date-dow"]=typedValue.getDay();
    }
    var parts=[];
    TypeStore.locale.datetime.partsOrder.forEach(function(partName, i){
        if(i){
            parts.push(fPart(TypeStore.locale.datetime.dateSeparator,"date-sep"));
        }
        var part=partData[partName];
        if(partName==='year'){
            part=part.toString();
            part=fParts([fPart(part.substr(0,part.length-2),"date-century"),part.substr(part.length-2)],"date-year");
        }else{
            part=fPart(part,"date-"+partName)
        }
        parts.push(part);
    });
    return fParts(parts, "date", attrs);
};
TypeStore.type.date.prototype.fromLocalString=function fromLocalString(textWithLocalValue){
    var arr=[new Date().getFullYear(),0,0];
    var partsPositions={year:0, month:1, day:2};
    var i=0;
    textWithLocalValue.replace(/\d+/g, function(number){
        arr[partsPositions[TypeStore.locale.datetime.partsOrder[i++]]]=Number(number);
    });
    return bestGlobals.date.array(arr);
};

TypeStore.type.interval = function TypeArrayInterval(){ TypeBase.apply(this, arguments); };
TypeStore.type.interval.prototype = Object.create(TypeBase.prototype);
TypeStore.type.interval.prototype.typeDbPg='interval';
TypeStore.type.interval.prototype.pgSpecialParse=true;
TypeStore.type.interval.prototype.pg_OID=1186;
TypeStore.type.interval.prototype.partDefs=[
    {name:'years'  , optative:true , sufix:'Y '},
    {name:'months' , optative:true , sufix:'M '},
    {name:'days'   , optative:true , sufix:'D '},
    {name:'hours'  , optative:false, sufix:':' },
    {name:'minutes', optative:false, sufix:':' , twoDigits:true },
    {name:'seconds', optative:false, sufix:''  , twoDigits:true },
    {name:'ms'     , opattive:true , sufix:''  , prefix:'.', decimals: true}
];
// constructorFunction:new PostgresInterval().constructor,
TypeStore.type.interval.prototype.regExp=/^-?\s*(?:(\d+)(?!\d)\s*(?:y|years?|años?|ann?i?os?)\s*)?(?:(\d+)(?!\d)\s*(?:m|months?|mese?s?)\s*)?(?:(\d+)(?!\d)\s*(?:d|days?|días?|dias?)\s*)?(?:(\d+)(?!\d)\s*(?:h|:|hours?|horas?)\s*)?(?:(\d+)(?!\d)(?:\s*(?:m|:|'|min|minutes?|minutos?))?\s*)?(?:(\d+)(?!\d)(?:\s*(?:s|"|sec|seg|seconds?|segundos?))?(?:\s*(\.\d+))?\s*)?$/i; // eslint-disable-line sonarjs/regex-complexity -- every part of the format is optional; it is linear because a number never splits
TypeStore.type.interval.prototype.fromString=function fromString(stringWithInterval, typeInfo){
    var self = this; // eslint-disable-line unicorn/no-this-assignment
    typeInfo = typeInfo || this.typeInfo;
    if(!isNaN(stringWithInterval)){ // eslint-disable-line unicorn/prefer-number-properties -- the text is converted to a number on purpose
        if(!typeInfo.timeUnit){
            throw new TypeError('NOT timeInterval');
        }
        stringWithInterval=stringWithInterval+typeInfo.timeUnit;
    }
    var matches=stringWithInterval.match(self.regExp);
    /* istanbul ignore next */
    if(!matches){
        return null;
    }
    var interval={};
    self.partDefs.forEach(function(partDef, i){
        if(matches[i+1]){
            if (partDef.decimals && matches[i+1]) {
                interval[partDef.name] = ('0' + matches[i+1]) * 1000;
            } else {
                interval[partDef.name] = Number(matches[i+1]);
            }
        }
    });
    if (stringWithInterval[0] === '-') { interval.negative=true; }
    return bestGlobals.timeInterval(interval);
};
TypeStore.type.interval.prototype.isValidTypedData=function isValidTypedData(object){
    return object===null || object instanceof bestGlobals.TimeInterval;
    // return object===null || object instanceof TypeStore.type.interval.constructorFunction;
};
TypeStore.type.interval.prototype.toPlainString=function toPlainString(typedValue){
    if(this.typeInfo.format === 'hours') return typedValue.toHms();
    if(this.typeInfo.format === 'hm') return typedValue.toHm();
    return typedValue.toPlainString();
    /*
    var module = TypeStore.type.interval;
    var t = module.partDefs.map(function(partDef, i){
        var value=typedValue[partDef.name]||0;
        if(!partDef.optative && (typedValue.hours>0||typedValue.minutes>0||typedValue.seconds>0) || value){
            return (partDef.twoDigits && value<10?'0':'')+value+partDef.sufix;
        }
    }).join('').trim();
    return t;
    */
};
TypeStore.type.interval.prototype.toPlainJson=function toPlainJson(typedValue){
    return typedValue.toPlainString();
};
TypeStore.type.interval.prototype.fromPlainJson=function fromPlainJson(typedValue){
    if(typedValue instanceof Object){
        if(typedValue.timeInterval){
            return bestGlobals.timeInterval(typedValue.timeInterval);
        }
        return bestGlobals.timeInterval(typedValue);
    }else{
        return this.fromString(typedValue);
    }
};
TypeStore.type.interval.prototype.toExcelValue=function toExcelValue(typedValue){
    return typedValue.timeInterval.ms?typedValue.timeInterval.ms/(1000*60*60*24):null;
};
TypeStore.type.interval.prototype.toExcelType=function toExcelType(typedValue){
    return 'n';
};
TypeStore.type.interval.prototype.fromExcelCell=function fromExcelCell(cell){
    return cell.v!=null?bestGlobals.timeInterval(cell.v*1000*60*60*24).toPlainString():null;
};
TypeStore.type.interval.prototype.convertXlsxNowCell=function convertXlsxNowCell(cell, findings, address){
    if(typeof cell.v === 'number'){
        return bestGlobals.timeInterval({ms:cell.v*1000*60*60*24}).toPlainString();
    }
    var value = this.fromString(cell.w);
    if(value == null){
        throw findingError('interval-not-understood', cell);
    }
    addFinding(findings, 'interval-from-text', cell, address);
    return value;
};
TypeStore.type.interval.prototype.xlsxNowInvalidCode='interval-invalid';
// rounded to the millisecond because a fraction of a day rarely is an exact number: 10:20 is 0.4305555...
function splitSerial(serial){ // eslint-disable-line unicorn/consistent-function-scoping
    var msPerDay = 1000*60*60*24;
    var ms = Math.round(serial*msPerDay);
    var days = Math.floor(ms/msPerDay);
    return {days:days, ms:ms-days*msPerDay};
}
TypeStore.type.timestamp = function TypeTimestamp(){ TypeBase.apply(this, arguments); };
TypeStore.type.timestamp.prototype = Object.create(TypeBase.prototype);
TypeStore.type.timestamp.prototype.typeDbPg='timestamp';
TypeStore.type.timestamp.prototype.pgSpecialParse=true;
TypeStore.type.timestamp.prototype.pg_OIDS=[1114/*,1184*/];
// constructorFunction:new PostgresInterval().constructor,
TypeStore.type.timestamp.prototype.fromString=function fromString(text){
    return bestGlobals.datetime.iso(text);
};
TypeStore.type.timestamp.prototype.xlsxNowInvalidCode='timestamp-invalid';
TypeStore.type.timestamp.prototype.convertXlsxNowCell=function convertXlsxNowCell(cell, findings, address){
    if(typeof cell.v !== 'number'){
        var value = this.fromString(cell.w);
        addFinding(findings, 'timestamp-from-text', cell, address);
        return value;
    }
    var serial = splitSerial(cell.v);
    // the serial counts the days from 1899-12-31 and counts 1900-02-29, a day that never was
    var date = bestGlobals.date.ymd(1899,12,31).add({days: serial.days-(serial.days>60?1:0)});
    return bestGlobals.datetime.ymdHmsM(
        date.getFullYear(), date.getMonth()+1, date.getDate(),
        Math.floor(serial.ms/3600000), Math.floor(serial.ms/60000)%60, Math.floor(serial.ms/1000)%60, serial.ms%1000
    );
};
TypeStore.type.timestamp.prototype.isValidTypedData=function isValidTypedData(object){
    return object===null || object instanceof bestGlobals.Datetime;
};
TypeStore.type.timestamp.prototype.toPlainString=function toPlainString(typedValue){
    return typedValue.toYmdHmsM();
};

// https://www.postgresql.org/docs/current/sql-createtype.html
TypeStore.type.time = function TypeArrayTime(){ TypeBase.apply(this, arguments); };
TypeStore.type.time.prototype = Object.create(TypeBase.prototype);
TypeStore.type.time.prototype.typeDbPg='time';
TypeStore.type.time.prototype.pgSpecialParse=true;
TypeStore.type.time.prototype.toPlainString=function toPlainString(typedValue){
    return typedValue+'';
};
TypeStore.type.time.prototype.pg_OID=1083;
TypeStore.type.time.prototype.partDefs=[
    {name:'hours'  , optative:false, sufix:':' },
    {name:'minutes', optative:false, sufix:':' , twoDigits:true },
    {name:'seconds', optative:false, sufix:''  , twoDigits:true },
];
// constructorFunction:new PostgresInterval().constructor,
TypeStore.type.time.prototype.regExp=/^\s*(?:(\d+)(?!\d)\s*(?:h|:|hours?|horas?)\s*)?(?:(\d+)(?!\d)(?:\s*(?:m|:|'|min|minutes?|minutos?))?\s*)?(?:(\d+)(?!\d)(?:\s*(?:s|"|sec|seg|seconds?|segundos?))?\s*)?$/i; // eslint-disable-line sonarjs/regex-complexity -- every part of the format is optional; it is linear because a number never splits
TypeStore.type.time.prototype.fromString=function fromString(stringWithTime){
    var value = this.toLocalString(stringWithTime);
    if (value.length <1 ) throw new TypeError("NOT time")
    return value;
};
TypeStore.type.time.prototype.xlsxNowInvalidCode='time-invalid';
TypeStore.type.time.prototype.convertXlsxNowCell=function convertXlsxNowCell(cell, findings, address){
    var value;
    if(typeof cell.v !== 'number'){
        value = this.fromString(cell.w);
        addFinding(findings, 'time-from-text', cell, address);
        return value;
    }
    var serial = splitSerial(cell.v);
    var ms = serial.ms;
    var minutes = Math.floor(ms/60000)%60;
    var seconds = Math.floor(ms/1000)%60;
    // the milliseconds are written only when there are some: a time does not hold them, and fromString says so
    value = this.fromString(
        Math.floor(ms/3600000)+':'+(minutes<10?'0':'')+minutes+':'+(seconds<10?'0':'')+seconds+(ms%1000?'.'+String(ms%1000).padStart(3,'0'):'')
    );
    if(serial.days){
        addFinding(findings, 'time-from-date-with-time', cell, address);
    }
    return value;
};
TypeStore.type.time.prototype.isValidTypedData=function isValidTypedData(object){
    return object === null || this.regExp.test(object);
};
TypeStore.type.time.prototype.toLocalParts=function toLocalParts(typedValue,fPart,fParts){
    var str = this.toPlainString(typedValue);
    var rta = [];
    str.replace(/^\s*0?([1-2]?\d):(\d\d)(:(\d\d))?$/, function(str, hour, minutes, dot, seconds){
        rta.push(fPart(hour,"time-hour"), fPart(':',"time-colon"), fPart(minutes,"time-min"));
        if (seconds !== '00' && seconds != null) {
            rta.push(fPart(':',"time-colon"), fPart(seconds,"time-sec"));
        }
    });
    return fParts(rta, "time");
};

Object.defineProperty(TypeStore.type.time.prototype, 'align', {
    get: function(){ return TypeStore.locale.number.align; }
});


// https://www.postgresql.org/docs/current/sql-createtype.html
// https://www.postgresql.org/docs/current/rangetypes.html

/** @param {{typeName:string, pg_OID?:number, typeDbPg?:string}} param */
function rangeOf(param){
    var result = function TypeRangeof(){ TypeBase.apply(this, arguments); };
    result.prototype = Object.create(TypeBase.prototype);
    result.prototype.toPlainString=function toPlainString(typedValue){
        return typedValue;
    };
    result.prototype.fromString=function fromString(textValue){
        return textValue;
    };
    result.prototype.typeDbPg=param.typeDbPg || param.typeName+'_range';
    if (param.pg_OID) result.prototype.pg_OID=param.pg_OID;

    result.prototype.isValidTypedData=function isValidTypedData(typedData){
        return typedData === null || typeof typedData === 'string' && typedData.trim() !== '';
    };
    return result

}

TypeStore.type.time_range=rangeOf({typeName:'time'});
TypeStore.type.time_multirange=rangeOf({typeName:'time', typeDbPg:'time_multirange'});
TypeStore.type.tsrange=rangeOf({typeName:'timestamp', typeDbPg:'tsrange', pg_OID:3908});

TypeStore.type.gpoint = function TypeTimestamp(){ TypeBase.apply(this, arguments); };
TypeStore.type.gpoint.prototype = Object.create(TypeBase.prototype);
TypeStore.type.gpoint.prototype.typeDbPg='geography(point,4326)';
TypeStore.type.gpoint.prototype.pgSpecialParse=true;

TypeStore.type.point = function TypeTimestamp(){ TypeBase.apply(this, arguments); };
TypeStore.type.point.prototype = Object.create(TypeBase.prototype);
TypeStore.type.point.prototype.typeDbPg='point';
TypeStore.type.point.prototype.pg_OID='600';
TypeStore.type.point.prototype.fromString = function fromString(textValue){
    return textValue// .slice(1,-1);
};
TypeStore.type.point.prototype.pgSpecialParse=true;
TypeStore.type.point.prototype.isValidTypedData=function isValidTypedData(typedData){
    return typedData === null || typeof typedData === 'string' && /^\(?-?\d+(\.\d*),-?\d+(\.\d*)\)?$/.test(typedData);
};
TypeStore.type.point.prototype.toPlainString=function toPlainString(typedData){
    return typedData.slice(1,-1)
};
TypeStore.type.point.prototype.toHtml=function toHtml(typedData){
    var result
    typedData.replace(/^(\()(-?\d+(?:\.\d*))(,)(-?\d+(?:\.\d*))(\))$/, (_, left, x, comma, y, right) => {
        result = html.span({class:'point'},[
            // html.span({class:'left-parenthesis'}, left),
            html.span({class:'x-coor'}, x),
            html.span({class:'comma'}, comma),
            html.span({class:'y-coor'}, y),
            // html.span({class:'right-parenthesis'}, right),
        ])
    });
    return result;
};


// PostgresInterval.prototype.typeStore={type:'interval'};

json4all.addType(bestGlobals.TimeInterval,{
    construct: function construct(value){
        return new bestGlobals.TimeInterval(value);
    },
    deconstruct: function deconstruct(o){
        return o.timeInterval;
    },
});

/*
json4all.addType(bestGlobals.Datetime,{
    construct: function construct(value){
        return new bestGlobals.Datetime(value);
    },
    deconstruct: function deconstruct(o){
        return o.parts;
    },
});
*/

json4all.addType(Big,{
    construct: function construct(value){
        return new Big(value);
    },
    deconstruct: function deconstruct(o){
        return o.toString();
    },
});

bestGlobals.registerJson4All(json4all);

likeAr(TypeStore.type).forEach(function(typer, typeName){
    typer.prototype.typeName = typeName;
    /* istanbul ignore next */
    if(!typer.prototype.hasOwnProperty('constructor')){
        typer.prototype.constructor = typer;
    }
    /*
    json4all.addType(typeName,{
        construct: function construct(value){
            return new bestGlobals.TimeInterval(value);
        },
        deconstruct: function deconstruct(o){
            return o.timeInterval;
        },
    });
    */
});

/* istanbul ignore next */
TypeStore.completeTypeInfo = function(typeInfo){
    if(typeInfo.typeName in TypeStore.type){
        likeAr(TypeStore.type[typeInfo.typeName]).forEach(function(value, attr){
            if(!(attr in typeInfo)){
                typeInfo[attr]=value;
            }
        });
    }
};

TypeStore.TypeBase = TypeBase;

TypeStore.typerFrom = function typerFrom(typeInfo){
    return new TypeStore.type[typeInfo.typeName](typeInfo);
};

return TypeStore;

});
