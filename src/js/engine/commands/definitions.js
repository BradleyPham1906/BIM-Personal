

  /* ================= __acad3dV353: Tools and definitions, the plug-in unit, the pure part =================
     docs/research/research-adaptive-layout.md and docs/work-orders/v353/SPEC.md. A tool's schema checked and its arguments filled, versions compared, a design definition checked, inputs read from a Python script's header lines, the form made from them. Each function is a work order,
     added below as it is built; none uses another file's names. */

  function bimSchemaCheck(s, v, path) {
    var errors = [], own = Object.prototype.hasOwnProperty, prefix, i;
    path = path || '';
    if (!s || typeof s !== 'object') return [];
    if (s.enum && s.enum.indexOf(v) < 0) return [path + ': not one of ' + s.enum.join(', ')];
    if (s.type === 'number' || s.type === 'integer') {
      if (typeof v !== 'number' || !isFinite(v)) return [path + ': a number is needed'];
      if (s.type === 'integer' && v % 1 !== 0) errors.push(path + ': a whole number is needed');
      if (v < s.minimum) errors.push(path + ': at least ' + s.minimum);
      if (v > s.maximum) errors.push(path + ': at most ' + s.maximum);
    } else if (s.type === 'string' && typeof v !== 'string') {
      errors.push(path + ': text is needed');
    } else if (s.type === 'boolean' && typeof v !== 'boolean') {
      errors.push(path + ': true or false is needed');
    } else if (s.type === 'array') {
      if (!Array.isArray(v)) return [path + ': a list is needed'];
      if (v.length < s.minItems) errors.push(path + ': at least ' + s.minItems + ' items');
      for (i = 0; s.items && i < v.length; i++) {
        errors.push.apply(errors, bimSchemaCheck(s.items, v[i], path + '[' + i + ']'));
      }
    } else if (s.type === 'object') {
      if (!v || typeof v !== 'object' || Array.isArray(v)) return [path + ': an object is needed'];
      prefix = path ? path + '.' : '';
      (s.required || []).forEach(function (key) {
        if (!own.call(v, key)) errors.push(prefix + key + ': missing');
      });
      Object.keys(v).forEach(function (key) {
        if (s.properties && own.call(s.properties, key)) {
          errors.push.apply(errors, bimSchemaCheck(s.properties[key], v[key], prefix + key));
        }
      });
    }
    return errors;
  }

  function bimToolCheck(d) {
    if (!d || typeof d !== 'object' || Array.isArray(d)) return {error: 'not a tool'};
    if (typeof d.name !== 'string' || !/^[a-z][a-z0-9_]{0,63}$/.test(d.name)) return {error: 'bad name'};
    if (typeof d.description !== 'string' || !d.description) return {error: 'no description'};
    if (d.group !== 'read' && d.group !== 'edit') return {error: 'group is read or edit'};
    if (!d.inputSchema || d.inputSchema.type !== 'object') return {error: 'inputSchema must be an object schema'};
    return {ok: true};
  }

  function bimToolArgs(d, args) {
    var copy = {}, props = d.inputSchema.properties || {}, errors;
    function put(key, value) {
      Object.defineProperty(copy, key, {value: value, enumerable: true, writable: true, configurable: true});
    }
    Object.keys(args || {}).forEach(function (key) { put(key, args[key]); });
    Object.keys(props).forEach(function (key) {
      if (!Object.prototype.hasOwnProperty.call(copy, key) && props[key] && props[key].default !== undefined) {
        put(key, props[key].default);
      }
    });
    errors = bimSchemaCheck(d.inputSchema, copy, '');
    return errors.length ? {errors: errors} : {args: copy};
  }

  function bimSemverCmp(a, b) {
    var re = /^(\d+)\.(\d+)\.(\d+)$/, i, x, y;
    if (typeof a !== 'string' || typeof b !== 'string' || !re.test(a) || !re.test(b)) return NaN;
    a = a.split('.');
    b = b.split('.');
    for (i = 0; i < 3; i++) {
      x = a[i].replace(/^0+/, '');
      y = b[i].replace(/^0+/, '');
      if (x !== y) return (x.length === y.length ? x < y : x.length < y.length) ? -1 : 1;
    }
    return 0;
  }

  function bimDefCheck(d) {
    var keys, i, name, input;
    function record(value) {
      return value && typeof value === 'object' && !Array.isArray(value);
    }
    if (!d || d.format !== 'design-definition') return {error: 'not a design definition'};
    if (typeof d.id !== 'string' || !/^[a-z0-9_-]+::[a-z0-9_-]+$/i.test(d.id)) return {error: 'bad id'};
    if (isNaN(bimSemverCmp(d.version, '0.0.0'))) return {error: 'bad version'};
    if (!record(d.inputs)) return {error: 'no inputs'};
    keys = Object.keys(d.inputs);
    for (i = 0; i < keys.length; i++) {
      name = keys[i];
      input = d.inputs[name];
      if (!/^[a-z_][a-z0-9_]*$/i.test(name)) return {error: 'bad input name ' + name};
      if (!input || ['number', 'integer', 'string', 'boolean'].indexOf(input.type) < 0) {
        return {error: 'input ' + name + ': type is number, integer, string or boolean'};
      }
      if (input.default !== undefined && bimSchemaCheck(input, input.default, '').length) {
        return {error: 'input ' + name + ': its default does not fit'};
      }
    }
    if (!record(d.outputs)) return {error: 'no outputs'};
    if (!d.body || ['graph', 'rules', 'python'].indexOf(d.body.kind) < 0) {
      return {error: 'body kind is graph, rules or python'};
    }
    return {ok: true};
  }

  function bimDefFromHeader(src) {
    var lines = src.split(/\r?\n/, 60), inputs = {}, order = [], i, m, prefix, type, arg, value, field, bounds;
    var re = /^#\s*input\s+([A-Za-z_][A-Za-z0-9_]*)\s*:\s*([a-z]+)(?:\(([^)]*)\))?\s*(?:=\s*([^|]*?))?\s*(?:\|\s*(.*))?$/;
    for (i = 0; i < lines.length; i++) {
      m = re.exec(lines[i]);
      if (!m) continue;
      prefix = 'line ' + (i + 1) + ': ';
      type = m[2];
      arg = m[3];
      value = m[4];
      field = {type: type};
      if (type === 'number' || type === 'integer') {
        if (arg !== undefined) {
          bounds = arg.split('..');
          if (bounds.length !== 2 || !bounds[0].trim() || !bounds[1].trim() ||
              !isFinite(Number(bounds[0])) || !isFinite(Number(bounds[1]))) {
            return {error: prefix + 'range is a..b'};
          }
          field.minimum = Number(bounds[0]);
          field.maximum = Number(bounds[1]);
        }
        if (value && !isFinite(Number(value))) return {error: prefix + 'default is not a number'};
        if (value) field.default = Number(value);
      } else if (type === 'bool') {
        field.type = 'boolean';
        if (value) field.default = value === 'true';
      } else if (type === 'choice' || type === 'text') {
        field.type = 'string';
        if (type === 'choice') {
          if (!arg || !arg.trim()) return {error: prefix + 'choice needs its options'};
          field.enum = arg.split(',').map(function (option) { return option.trim(); });
        }
        if (value) field.default = value;
      } else {
        return {error: prefix + 'unknown type ' + type};
      }
      if (m[5]) field.description = m[5].trim();
      Object.defineProperty(inputs, m[1], {value: field, enumerable: true, writable: true, configurable: true});
      order.push(m[1]);
    }
    return {inputs: inputs, order: order};
  }

  function bimDefForm(inputs, order) {
    var fields = [], names = Array.isArray(order) && order.length ? order : Object.keys(inputs);
    names.forEach(function (name) {
      var s, control;
      if (!Object.prototype.hasOwnProperty.call(inputs, name) || !inputs[name]) return;
      s = inputs[name];
      control = s.enum ? 'select' : s.type === 'boolean' ? 'checkbox' : s.type === 'string' ? 'text' : 'number';
      fields.push({name: name, label: s.description || name, control: control,
        step: s.type === 'integer' ? 1 : 'any', min: s.minimum, max: s.maximum,
        choices: s.enum || null, value: s.default});
    });
    return fields;
  }
export { bimDefCheck, bimDefForm, bimDefFromHeader, bimToolArgs, bimToolCheck };
